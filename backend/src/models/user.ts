import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  tokens: { token: string }[];
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      default: 'Ё-мое',
      minlength: 2,
      maxlength: 30,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },

    tokens: {
      type: [
        {
          token: {
            type: String,
            required: true,
          },
        },
      ],
      select: false,
      default: [],
    },
  },
  { versionKey: false },
);

export default mongoose.model<IUser>('user', userSchema);
