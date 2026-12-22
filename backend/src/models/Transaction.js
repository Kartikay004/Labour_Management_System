import mongoose from 'mongoose';
import { roundCurrency } from '../utils/currency.js';

const transactionSchema = new mongoose.Schema(
  {
    labourerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Labourer',
      required: [true, 'Labourer reference is required'],
      index: true
    },
    transactionDate: {
      type: String,
      required: [true, 'Transaction date is required (YYYY-MM-DD)'],
      index: true
    },
    type: {
      type: String,
      enum: {
        values: ['Advance', 'Wage Payment', 'Refund/Credit'],
        message: '{VALUE} is not a valid transaction type'
      },
      required: [true, 'Transaction type is required'],
      index: true
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero']
    },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Bank Transfer', 'UPI', 'Other'],
      default: 'Cash'
    },
    referenceNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100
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

// Pre-save to round amount to 2 decimal places
transactionSchema.pre('save', function (next) {
  if (this.amount) {
    this.amount = roundCurrency(this.amount);
  }
  next();
});

transactionSchema.index({ labourerId: 1, transactionDate: 1 });
transactionSchema.index({ type: 1, transactionDate: 1 });

const Transaction = mongoose.model('Transaction', transactionSchema);
export default Transaction;
