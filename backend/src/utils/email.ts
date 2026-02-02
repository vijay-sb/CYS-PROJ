import nodemailer from 'nodemailer';

// Create a transporter using environment variables
// For development, you can use services like Mailtrap, Gmail, or any SMTP server
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendPasswordResetOTP = async (email: string, otp: string): Promise<boolean> => {
  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || '"KeyFortress" <noreply@keyfortress.com>',
      to: email,
      subject: 'Password Reset OTP - KeyFortress',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #6366f1; margin: 0;">🔐 KeyFortress</h1>
            <p style="color: #6b7280; margin-top: 5px;">Secure Secret Management</p>
          </div>
          
          <div style="background: #f9fafb; border-radius: 12px; padding: 30px; text-align: center;">
            <h2 style="color: #1f2937; margin-top: 0;">Password Reset Request</h2>
            <p style="color: #4b5563; margin-bottom: 25px;">
              Use the following OTP to reset your password. This code expires in 10 minutes.
            </p>
            
            <div style="background: #6366f1; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 20px 40px; border-radius: 8px; display: inline-block;">
              ${otp}
            </div>
            
            <p style="color: #9ca3af; font-size: 14px; margin-top: 25px;">
              If you didn't request this password reset, please ignore this email or contact support.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; color: #9ca3af; font-size: 12px;">
            <p>This is an automated message from KeyFortress. Please do not reply.</p>
          </div>
        </div>
      `,
      text: `Your KeyFortress password reset OTP is: ${otp}. This code expires in 10 minutes.`,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Password reset OTP sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Failed to send email:', error);
    return false;
  }
};

// Generate a 6-digit OTP
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const sendLoginOTP = async (email: string, otp: string): Promise<boolean> => {
  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || '"KeyFortress" <noreply@keyfortress.com>',
      to: email,
      subject: 'Login Verification OTP - KeyFortress',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #6366f1; margin: 0;">🔐 KeyFortress</h1>
            <p style="color: #6b7280; margin-top: 5px;">Secure Secret Management</p>
          </div>
          
          <div style="background: #f9fafb; border-radius: 12px; padding: 30px; text-align: center;">
            <h2 style="color: #1f2937; margin-top: 0;">Login Verification</h2>
            <p style="color: #4b5563; margin-bottom: 25px;">
              Use the following OTP to complete your login. This code expires in 10 minutes.
            </p>
            
            <div style="background: #10b981; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 20px 40px; border-radius: 8px; display: inline-block;">
              ${otp}
            </div>
            
            <p style="color: #9ca3af; font-size: 14px; margin-top: 25px;">
              If you didn't attempt to login, please secure your account immediately.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; color: #9ca3af; font-size: 12px;">
            <p>This is an automated message from KeyFortress. Please do not reply.</p>
          </div>
        </div>
      `,
      text: `Your KeyFortress login verification OTP is: ${otp}. This code expires in 10 minutes.`,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Login OTP sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Failed to send login OTP email:', error);
    return false;
  }
};
