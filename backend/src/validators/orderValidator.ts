import { celebrate, Joi, Segments } from 'celebrate';

const validateCreateOrder = celebrate({
  [Segments.BODY]: Joi.object().keys({
    payment: Joi.string()
      .valid('card', 'online')
      .required()
      .messages({
        'any.only': 'payment должен быть card или online',
        'any.required': 'payment обязателен',
      }),

    email: Joi.string()
      .email()
      .required()
      .messages({
        'string.email': 'Некорректный email',
        'any.required': 'Email обязателен',
      }),

    phone: Joi.string()
      .pattern(/^\+?[0-9]{10,15}$/)
      .required()
      .messages({
        'string.pattern.base': 'Некорректный телефон',
        'any.required': 'Телефон обязателен',
      }),

    address: Joi.string()
      .min(5)
      .required()
      .messages({
        'string.min': 'Адрес слишком короткий',
        'any.required': 'Адрес обязателен',
      }),

    total: Joi.number()
      .min(0)
      .required()
      .messages({
        'number.base': 'total должен быть числом',
        'number.min': 'total не может быть отрицательным',
        'any.required': 'total обязателен',
      }),

    items: Joi.array()
      .items(Joi.string().hex().length(24))
      .min(1)
      .required()
      .messages({
        'array.min': 'Должен быть хотя бы 1 товар',
        'any.required': 'items обязателен',
      }),
  }),
});

export default validateCreateOrder;
