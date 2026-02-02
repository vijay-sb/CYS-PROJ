import { Router } from 'express';
import { signup, login, verifyMfa, verifyLoginOtp, forgotPassword, resetPassword } from '../controllers/authController';

const router = Router();

router.post('/signup', signup);
router.post('/login', login);

// Allow verify-mfa to be called either anonymously (if part of login flow with userId provided)
// or protected. For now, we left the controller logic flexible. 
// If we want to strictly protect it:
router.post('/verify-mfa', verifyMfa); 
// Note: If this is strictly for the logged-in user, we should use authenticateToken.
// But if it's the 2nd step of login, we might not have a token yet. 
// The controller expects `userId` in body, so it works without token. 
// Ideally, for 2-step login, `login` would return a temp token or `userId` and then `verify-mfa` issues the real token.
// Given the requirements "Login: ... Return a JWT token", 1-step is implied for the basic flow or 2FA is optional/post-login check.

// Password reset routes
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Login OTP verification
router.post('/verify-login-otp', verifyLoginOtp);

export default router;
