const Notification = require('../models/Notification');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');

const getNotifications = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = { userId: req.user._id };
    if (req.query.read === 'true') filter.isRead = true;
    if (req.query.read === 'false') filter.isRead = false;
    const [data, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ userId: req.user._id, isRead: false })
    ]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit), unreadCount });
  } catch (error) { next(error); }
};

const readNotification = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'notification id');
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: true }, { returnDocument: 'after' });
    if (!notification) throw httpError(404, 'Notification not found');
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });
    res.status(200).json({ data: notification, unreadCount });
  } catch (error) { next(error); }
};

const unreadNotification = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'notification id');
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: false }, { returnDocument: 'after' });
    if (!notification) throw httpError(404, 'Notification not found');
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });
    res.status(200).json({ data: notification, unreadCount });
  } catch (error) { next(error); }
};

const readAllNotifications = async (req, res, next) => {
  try {
    const result = await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
    res.status(200).json({ modifiedCount: result.modifiedCount, unreadCount: 0 });
  } catch (error) { next(error); }
};

const deleteNotification = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'notification id');
    const notification = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!notification) throw httpError(404, 'Notification not found');
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, isRead: false });
    res.status(200).json({ message: 'Notification deleted', unreadCount });
  } catch (error) { next(error); }
};

module.exports = { getNotifications, readNotification, unreadNotification, readAllNotifications, deleteNotification };
