import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String, required: true, trim: true, lowercase: true, unique: true,
      maxlength: 254, match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email'],
    },
    course: { type: String, required: true, trim: true, maxlength: 100 },
    year: {
      type: Number, required: true, min: 1, max: 5,
      validate: { validator: Number.isInteger, message: 'year must be a whole number' },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (doc, ret) => { delete ret._id; return ret; },
    },
  }
);

export default mongoose.model('Student', schema);
