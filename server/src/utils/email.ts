import nodemailer from 'nodemailer';
import mjml2html from 'mjml';
import { env } from '../config/env';
import logger from './logger';

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransporter({
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT),
    secure: env.SMTP_SECURE === 'true',
    auth: env.SMTP_USER && env.SMTP_PASS
      ? {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        }
      : undefined,
  });
};

// Email templates
const getEmailTemplate = (type: string, data: any): string => {
  const templates: Record<string, string> = {
    passwordReset: `
      <mjml>
        <mj-body>
          <mj-section>
            <mj-column>
              <mj-text font-size="20px" font-weight="bold" align="center">
                Password Reset Request
              </mj-text>
              <mj-text font-size="16px">
                Hi ${data.name},
              </mj-text>
              <mj-text font-size="16px">
                We received a request to reset your password. Click the button below to reset it:
              </mj-text>
              <mj-button href="${data.resetLink}" background-color="#4F46E5" color="white">
                Reset Password
              </mj-button>
              <mj-text font-size="14px" color="#666">
                This link will expire in 30 minutes. If you didn't request this, please ignore this email.
              </mj-text>
              <mj-text font-size="14px" color="#666">
                Or copy and paste this link: ${data.resetLink}
              </mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `,
    emailVerification: `
      <mjml>
        <mj-body>
          <mj-section>
            <mj-column>
              <mj-text font-size="20px" font-weight="bold" align="center">
                Verify Your Email
              </mj-text>
              <mj-text font-size="16px">
                Hi ${data.name},
              </mj-text>
              <mj-text font-size="16px">
                Please verify your email address by clicking the button below:
              </mj-text>
              <mj-button href="${data.verificationLink}" background-color="#4F46E5" color="white">
                Verify Email
              </mj-button>
              <mj-text font-size="14px" color="#666">
                This link will expire in 24 hours.
              </mj-text>
              <mj-text font-size="14px" color="#666">
                Or copy and paste this link: ${data.verificationLink}
              </mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `,
    welcome: `
      <mjml>
        <mj-body>
          <mj-section>
            <mj-column>
              <mj-text font-size="24px" font-weight="bold" align="center">
                Welcome to Auth Starter!
              </mj-text>
              <mj-text font-size="16px">
                Hi ${data.name},
              </mj-text>
              <mj-text font-size="16px">
                Thank you for signing up! We're excited to have you on board.
              </mj-text>
              <mj-button href="${env.CLIENT_ORIGIN}/dashboard" background-color="#4F46E5" color="white">
                Get Started
              </mj-button>
              <mj-text font-size="14px" color="#666">
                If you have any questions, feel free to reach out to our support team.
              </mj-text>
            </mj-column>
          </mj-section>
        </mj-body>
      </mjml>
    `,
  };

  const mjml = templates[type];
  if (!mjml) {
    throw new Error(`Email template '${type}' not found`);
  }

  const { html, errors } = mjml2html(mjml);
  if (errors.length > 0) {
    logger.error('MJML compilation errors:', errors);
  }

  return html;
};

// Send email function
export const sendEmail = async (options: {
  to: string;
  subject: string;
  template: string;
  data: any;
}) => {
  try {
    const transporter = createTransporter();
    const html = getEmailTemplate(options.template, options.data);

    const mailOptions = {
      from: env.MAIL_FROM,
      to: options.to,
      subject: options.subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error('Email sending failed:', error);
    throw error;
  }
};

// Specific email functions
export const sendPasswordResetEmail = async (
  email: string,
  name: string,
  resetToken: string
) => {
  const resetLink = `${env.PASSWORD_RESET_URL}?token=${resetToken}`;
  
  return sendEmail({
    to: email,
    subject: 'Password Reset Request',
    template: 'passwordReset',
    data: { name, resetLink },
  });
};

export const sendEmailVerification = async (
  email: string,
  name: string,
  verificationToken: string
) => {
  const verificationLink = `${env.EMAIL_VERIFICATION_URL}?token=${verificationToken}`;
  
  return sendEmail({
    to: email,
    subject: 'Verify Your Email',
    template: 'emailVerification',
    data: { name, verificationLink },
  });
};

export const sendWelcomeEmail = async (email: string, name: string) => {
  return sendEmail({
    to: email,
    subject: 'Welcome to Auth Starter!',
    template: 'welcome',
    data: { name },
  });
};