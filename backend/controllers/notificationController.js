const Notification = require('../models/Notification');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');

const getNotifications = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { userId: req.user._id };
    const [data, total] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments(filter)
    ]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

const readNotification = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'notification id');
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: true }, { new: true });
    if (!notification) throw httpError(404, 'Notification not found');
    res.status(200).json({ data: notification });
  } catch (error) { next(error); }
};

const readAllNotifications = async (req, res, next) => {
  try {
    const result = await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    res.status(200).json({ modifiedCount: result.modifiedCount });
  } catch (error) { next(error); }
};

module.exports = { getNotifications, readNotification, readAllNotifications };
