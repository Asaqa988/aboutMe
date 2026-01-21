import mongoose from 'mongoose';

const candidateSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    index: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
  },
  phone: {
    type: String,
    default: null,
  },
  yearsOfExperience: {
    type: Number,
    min: 0,
    max: 50,
    default: null,
    index: true,
  },
  primaryRole: {
    type: String,
    default: null,
    index: true,
  },
  skills: {
    type: [String],
    default: [],
    index: true,
  },
  languages: {
    type: [String],
    default: [],
  },
  certifications: {
    type: [String],
    default: [],
  },
  location: {
    type: String,
    default: null,
    index: true,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  // Metadata for tracking extraction quality
  _extractionMeta: {
    fieldsExtracted: {
      type: [String],
      default: [],
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    extractedAt: {
      type: Date,
      default: Date.now,
    },
  },
}, {
  timestamps: true,
});

// Indexes for common queries
candidateSchema.index({ yearsOfExperience: 1, primaryRole: 1 });
candidateSchema.index({ skills: 1 });
candidateSchema.index({ location: 1 });
candidateSchema.index({ uploadedAt: -1 });

// Virtual for full profile URL (if needed)
candidateSchema.virtual('profileUrl').get(function() {
  return `/api/candidates/${this._id}`;
});

const Candidate = mongoose.model('Candidate', candidateSchema);

export default Candidate;
