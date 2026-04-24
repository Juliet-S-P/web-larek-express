import mongoose, { Document } from 'mongoose';
import fs from 'fs';
import path from 'path';

export interface IProduct extends Document {
  title: string;
  description?: string;
  category: string;
  image: {
    fileName: string;
    originalName: string;
  };
  price: number | null;
}

const productSchema = new mongoose.Schema<IProduct>({
  title: {
    type: String,
    unique: true,
    required: [true, 'Поле "title" должно быть заполнено'],
    minlength: [2, 'Минимальная длина поля "title" - 2'],
    maxlength: [30, 'Максимальная длина поля "title" - 30'],
  },

  description: {
    type: String,
  },

  category: {
    type: String,
    required: true,
  },

  image: {
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
  },

  price: {
    type: Number,
    default: null,
  },
});

productSchema.post('findOneAndDelete', function (doc: IProduct | null) {
  if (doc?.image?.fileName) {
    const filePath = path.join(
      'public',
      doc.image.fileName.replace('/images/', 'images/')
    );

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
});

export default mongoose.model<IProduct>('product', productSchema);