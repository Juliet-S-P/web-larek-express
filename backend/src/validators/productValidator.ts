import { celebrate, Joi, Segments } from 'celebrate';

export const validateCreateProduct = celebrate({
  [Segments.BODY]: Joi.object().keys({
    title: Joi.string()
      .min(2)
      .max(30)
      .required()
      .messages({
        'string.base': 'Название должно быть строкой',
        'string.empty': 'Название обязательно',
        'string.min': 'Минимум 2 символа',
        'string.max': 'Максимум 30 символов',
        'any.required': 'Название обязательно',
      }),

    description: Joi.string()
      .max(500)
      .allow('')
      .required()
      .messages({
        'string.max': 'Описание слишком длинное',
      }),

    category: Joi.string()
      .required()
      .messages({
        'any.required': 'Категория обязательна',
      }),

    image: Joi.object({
      fileName: Joi.string().required(),
      originalName: Joi.string().required(),
    }).required()
      .messages({
        'any.required': 'Изображение обязательно',
      }),

    price: Joi.number()
      .min(0)
      .allow(null)
      .messages({
        'number.base': 'Цена должна быть числом',
        'number.min': 'Цена не может быть отрицательной',
      }),
  }).unknown(false),
});

export const validateUpdateProduct = celebrate({
  [Segments.BODY]: Joi.object().keys({
    title: Joi.string()
      .min(2)
      .max(30)
      .messages({
        'string.base': 'Название должно быть строкой',
        'string.empty': 'Название не может быть пустым',
        'string.min': 'Минимум 2 символа',
        'string.max': 'Максимум 30 символов',
      }),

    description: Joi.string()
      .max(500)
      .allow('')
      .messages({
        'string.max': 'Описание слишком длинное',
      }),

    category: Joi.string()
      .messages({
        'string.base': 'Категория должна быть строкой',
      }),

    image: Joi.object({
      fileName: Joi.string().required(),
      originalName: Joi.string().required(),
    }).messages({
      'object.base': 'Некорректный формат изображения',
    }),

    price: Joi.number()
      .min(0)
      .allow(null)
      .messages({
        'number.base': 'Цена должна быть числом',
        'number.min': 'Цена не может быть отрицательной',
      }),
  })
    .min(1)
    .unknown(false),
});
