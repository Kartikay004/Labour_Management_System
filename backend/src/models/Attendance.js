import mongoose from 'mongoose';
import { roundCurrency } from '../utils/currency.js';

const attendanceSchema = new mongoose.Schema(
  {
    labourerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Labourer',
      required: [true, 'Labourer reference is required'],
      index: true
    },
    attendanceDate: {
      type: String,
      required: [true, 'Attendance date is required (YYYY-MM-DD)'],
      index: true
    },
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Half Day'],
      required: [true, 'Attendance status is required']
    },
    payableDays: {
      type: Number,
      required: true,
      min: 0,
      max: 1
    },
    wageSnapshot: {
      type: Number,
      required: [true, 'Wage snapshot is required'],
      min: [0, 'Wage snapshot cannot be negative']
    },
    earnedAmount: {
      type: Number,
      required: true,
      min: [0, 'Earned amount cannot be negative']
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Calculate payableDays and earnedAmount before validation/save
attendanceSchema.pre('validate', function (next) {
  if (this.status === 'Present') {
    this.payableDays = 1.0;
  } else if (this.status === 'Half Day') {
    this.payableDays = 0.5;
  } else {
    this.payableDays = 0.0;
  }

  const wage = Number(this.wageSnapshot) || 0;
  this.earnedAmount = roundCurrency(this.payableDays * wage);
  next();
});

// Ensure only one attendance per labourer per date
attendanceSchema.index({ labourerId: 1, attendanceDate: 1 }, { unique: true });
attendanceSchema.index({ attendanceDate: 1, status: 1 });

const Attendance = mongoose.model('Attendance', attendanceSchema);
export default Attendance;
