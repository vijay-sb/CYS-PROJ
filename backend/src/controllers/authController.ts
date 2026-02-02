import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { generateSecret, generateURI, verify } from 'otplib';
import prisma from '../utils/prisma';
import { Role } from '@prisma/client';
import { sendPasswordResetOTP, sendLoginOTP, generateOTP } from '../utils/email';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, role } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      res.status(400).json({ error: 'User already exists' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Generate MFA Secret (sync)
    const mfaSecret = generateSecret();

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: (role as Role) || Role.JUNIOR_DEV,
        mfaSecret,
      },
    });

    // Generate OTP Auth URL (sync)
    const otpAuthUrl = generateURI({
      secret: mfaSecret,
      label: email,
      issuer: 'KeyFortress',
    });

    res.status(201).json({
      message: 'User created successfully',
      userId: user.id,
      otpAuthUrl,
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    // Generate login OTP and send via email
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await prisma.user.update({
      where: { id: user.id },
      data: {
        loginOtp: otp,
        loginOtpExpiry: otpExpiry,
      },
    });

    const emailSent = await sendLoginOTP(user.email, otp);
    if (!emailSent) {
      res.status(500).json({ error: 'Failed to send verification email. Please try again.' });
      return;
    }

    // Return that OTP is required instead of token
    res.json({ 
      requiresOtp: true, 
      userId: user.id,
      message: 'OTP sent to your email. Please verify to complete login.' 
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const verifyMfa = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, userId } = req.body;

    if (!userId) {
      res.status(400).json({ error: 'User ID is required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.mfaSecret) {
      res.status(400).json({ error: 'User not found or MFA not enabled' });
      return;
    }

    // verify is async in v13
    const isValid = await verify({
      token,
      secret: user.mfaSecret,
    });

    if (isValid) {
      res.json({ message: 'MFA verified successfully', valid: true });
    } else {
      res.status(400).json({ error: 'Invalid MFA token', valid: false });
    }
  } catch (error) {
    console.error('MFA Verify error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Verify login OTP and complete login
export const verifyLoginOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, otp } = req.body;

    if (!userId || !otp) {
      res.status(400).json({ error: 'User ID and OTP are required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Verify OTP
    if (!user.loginOtp || user.loginOtp !== String(otp)) {
      res.status(400).json({ error: 'Invalid OTP' });
      return;
    }

    // Check expiry
    if (!user.loginOtpExpiry || new Date() > user.loginOtpExpiry) {
      res.status(400).json({ error: 'OTP has expired. Please login again.' });
      return;
    }

    // Clear the OTP
    await prisma.user.update({
      where: { id: user.id },
      data: {
        loginOtp: null,
        loginOtpExpiry: null,
      },
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({ token, role: user.role, userId: user.id, email: user.email });
  } catch (error) {
    console.error('Verify Login OTP error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Request password reset - sends OTP to email
export const forgotPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email: String(email) } });
    
    // Always return success to prevent email enumeration attacks
    if (!user) {
      res.json({ message: 'If an account exists with this email, you will receive a password reset OTP.' });
      return;
    }

    // Generate 6-digit OTP
    const otp = generateOTP();
    
    // Set OTP expiry to 10 minutes from now
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    // Store OTP and expiry in database
    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetOtp: otp,
        resetOtpExpiry: otpExpiry,
      },
    });

    // Send OTP via email
    const emailSent = await sendPasswordResetOTP(email, otp);

    if (!emailSent) {
      res.status(500).json({ error: 'Failed to send email. Please try again.' });
      return;
    }

    res.json({ message: 'If an account exists with this email, you will receive a password reset OTP.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Verify OTP and reset password
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      res.status(400).json({ error: 'Email, OTP, and new password are required' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email: String(email) } });

    if (!user) {
      res.status(400).json({ error: 'Invalid OTP or email' });
      return;
    }

    // Check if OTP exists and matches
    if (!user.resetOtp || user.resetOtp !== String(otp)) {
      res.status(400).json({ error: 'Invalid OTP' });
      return;
    }

    // Check if OTP has expired
    if (!user.resetOtpExpiry || new Date() > user.resetOtpExpiry) {
      res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
      return;
    }

    // Hash the new password
    const passwordHash = await bcrypt.hash(newPassword, 10);

    // Update password and clear OTP
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        resetOtp: null,
        resetOtpExpiry: null,
      },
    });

    res.json({ message: 'Password reset successfully. You can now login with your new password.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
