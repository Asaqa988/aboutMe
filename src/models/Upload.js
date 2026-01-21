import mongoose from 'mongoose';

const uploadSchema = new mongoose.Schema({
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    default: null, // null if parsing failed completely
  },
  originalFileName: {
    type: String,
    required: true,
  },
  originalFileUrl: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    required: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  parseStatus: {
    type: String,
    enum: ['pending', 'processing', 'success', 'partial', 'failed'],
    default: 'pending',
    index: true,
  },
  parseErrors: {
    type: [String],
    default: [],
  },
  fieldsExtracted: {
    type: [String],
    default: [],
  },
  fieldsMissing: {
    type: [String],
    default: [],
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  processedAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

// Index for querying uploads by status
uploadSchema.index({ parseStatus: 1, uploadedAt: -1 });

const Upload = mongoose.model('Upload', uploadSchema);

export default Upload;
