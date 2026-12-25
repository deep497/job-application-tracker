const mongoose = require('mongoose');

const statuses = ['Applied', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [100, 'Company cannot exceed 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [100, 'Role cannot exceed 100 characters'],
    },
    status: {
      type: String,
      enum: statuses,
      default: 'Applied',
    },
    appliedDate: {
      type: Date,
      required: [true, 'Applied date is required'],
    },
    jobLink: {
      type: String,
      trim: true,
      validate: {
        validator(value) {
          if (!value) return true;

          try {
            const url = new URL(value);
            return url.protocol === 'http:' || url.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Job link must be a valid HTTP or HTTPS URL',
      },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(document, result) {
        result.appliedDate = result.appliedDate.toISOString().slice(0, 10);
        return result;
      },
    },
  }
);

module.exports = mongoose.model('Application', applicationSchema);
module.exports.statuses = statuses;
