import request from 'supertest';
import app from '../index';
import User from '../models/User';
import { generateAccessToken } from '../utils/jwt';

describe('User Endpoints', () => {
  let user: any;
  let accessToken: string;

  beforeEach(async () => {
    // Create a test user
    user = new User({
      name: 'Test User',
      email: 'test@example.com',
      passwordHash: 'Test123!@#',
      provider: 'local',
      isEmailVerified: true,
      role: 'user',
    });
    await user.save();
    
    // Generate access token
    accessToken = generateAccessToken(user);
  });

  describe('GET /api/v1/users/me', () => {
    it('should get current user with valid token', async () => {
      const res = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toHaveProperty('id');
      expect(res.body.user.email).toBe('test@example.com');
      expect(res.body.user.name).toBe('Test User');
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('should reject request without token', async () => {
      const res = await request(app)
        .get('/api/v1/users/me');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should reject request with invalid token', async () => {
      const res = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('PATCH /api/v1/users/me', () => {
    it('should update user profile', async () => {
      const res = await request(app)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Updated Name',
          photoURL: 'https://example.com/photo.jpg',
        });

      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('Updated Name');
      expect(res.body.user.photoURL).toBe('https://example.com/photo.jpg');
      
      // Verify in database
      const updatedUser = await User.findById(user._id);
      expect(updatedUser?.name).toBe('Updated Name');
    });

    it('should update only specified fields', async () => {
      const res = await request(app)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'New Name Only',
        });

      expect(res.status).toBe(200);
      expect(res.body.user.name).toBe('New Name Only');
      expect(res.body.user.email).toBe('test@example.com'); // Unchanged
    });

    it('should reject update without token', async () => {
      const res = await request(app)
        .patch('/api/v1/users/me')
        .send({
          name: 'Updated Name',
        });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/v1/users/me/change-password', () => {
    it('should change password with correct current password', async () => {
      const res = await request(app)
        .post('/api/v1/users/me/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: 'Test123!@#',
          newPassword: 'NewPassword123!@#',
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('successfully');
      
      // Verify new password works
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'NewPassword123!@#',
        });
      
      expect(loginRes.status).toBe(200);
    });

    it('should reject with incorrect current password', async () => {
      const res = await request(app)
        .post('/api/v1/users/me/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: 'WrongPassword123!',
          newPassword: 'NewPassword123!@#',
        });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_PASSWORD');
    });

    it('should reject weak new password', async () => {
      const res = await request(app)
        .post('/api/v1/users/me/change-password')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          currentPassword: 'Test123!@#',
          newPassword: 'weak',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject for Google-only users', async () => {
      // Create Google-only user
      const googleUser = new User({
        name: 'Google User',
        email: 'google@example.com',
        provider: 'google',
        googleId: '123456789',
        isEmailVerified: true,
      });
      await googleUser.save();
      
      const googleToken = generateAccessToken(googleUser);
      
      const res = await request(app)
        .post('/api/v1/users/me/change-password')
        .set('Authorization', `Bearer ${googleToken}`)
        .send({
          currentPassword: 'any',
          newPassword: 'NewPassword123!@#',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('NO_PASSWORD');
    });
  });

  describe('DELETE /api/v1/users/me', () => {
    it('should delete user account', async () => {
      const res = await request(app)
        .delete('/api/v1/users/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('deleted');
      
      // Verify user is deleted
      const deletedUser = await User.findById(user._id);
      expect(deletedUser).toBeNull();
    });

    it('should reject deletion without token', async () => {
      const res = await request(app)
        .delete('/api/v1/users/me');

      expect(res.status).toBe(401);
    });
  });
});