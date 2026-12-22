import mongoose from 'mongoose';
import Counter from './Counter.js';

const labourerSchema = new mongoose.Schema(
  {
    labourerId: {
      type: String,
      unique: true,
      trim: true
    },
    name: {
      type: String,
      required: [true, 'Labourer full name is required'],
      trim: true,
      maxlength: 120
    },
    joiningDate: {
      type: String,
      required: [true, 'Joining date is required (YYYY-MM-DD)']
    },
    defaultDailyWage: {
      type: Number,
      required: [true, 'Default daily wage in INR is required'],
      min: [0, 'Daily wage cannot be negative']
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500
    },
    status: {
      type: String,
      enum: ['Active', 'Archived'],
      default: 'Active',
      index: true
    },
    archivedAt: {
      type: Date,
      default: null
    },
    archivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Pre-save hook to auto-generate sequential labourerId if not provided
labourerSchema.pre('save', async function (next) {
  if (!this.labourerId) {
    const seq = await Counter.getNextSequence('labourerId');
    this.labourerId = `LAB-${String(seq).padStart(4, '0')}`;
  }
  next();
});

// Indexes for fast lookup and search
labourerSchema.index({ name: 'text', labourerId: 'text' });
labourerSchema.index({ status: 1, name: 1 });

const Labourer = mongoose.model('Labourer', labourerSchema);
export default Labourer;
