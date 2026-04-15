import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  title: {
    type: String,
    unique: true,
    required: [true, 'Поле "title" должно быть заполнено'],
    minlength: [2, 'Минимальная длина поля "title" - 2'],
    maxlength: [30, 'Максимальная длина поля "title" - 30'],
  },

  description: {
    type: String,
    required: true,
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

export default mongoose.model('Product', productSchema);