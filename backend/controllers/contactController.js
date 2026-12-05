const Contact = require('../models/Contact');
const Company = require('../models/Company');
const httpError = require('../utils/httpError');
const validateObjectId = require('../utils/validateObjectId');
const getPagination = require('../utils/pagination');

const createContact = async (req, res, next) => {
  try {
    const { firstName, lastName, companyId } = req.body;
    if (!firstName || !lastName) throw httpError(400, 'firstName and lastName are required');
    validateObjectId(companyId, 'companyId');
    if (!(await Company.findById(companyId))) throw httpError(404, 'Company not found');
    const contact = await Contact.create(req.body);
    res.status(201).json({ data: contact });
  } catch (error) { next(error); }
};

const getContacts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const filter = {};
    if (req.query.companyId) {
      validateObjectId(req.query.companyId, 'companyId');
      filter.companyId = req.query.companyId;
    }
    if (req.query.search) {
      filter.$or = [
        { firstName: { $regex: req.query.search, $options: 'i' } },
        { lastName: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    const [data, total] = await Promise.all([
      Contact.find(filter).populate('companyId', 'name').skip(skip).limit(limit),
      Contact.countDocuments(filter)
    ]);
    res.status(200).json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
};

const getContactById = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'contact id');
    const contact = await Contact.findById(req.params.id).populate('companyId', 'name');
    if (!contact) throw httpError(404, 'Contact not found');
    res.status(200).json({ data: contact });
  } catch (error) { next(error); }
};

const updateContact = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'contact id');
    if (req.body.companyId) {
      validateObjectId(req.body.companyId, 'companyId');
      if (!(await Company.findById(req.body.companyId))) throw httpError(404, 'Company not found');
    }
    if (req.body.firstName === '' || req.body.lastName === '') throw httpError(400, 'Name fields cannot be empty');
    const contact = await Contact.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!contact) throw httpError(404, 'Contact not found');
    res.status(200).json({ data: contact });
  } catch (error) { next(error); }
};

const deleteContact = async (req, res, next) => {
  try {
    validateObjectId(req.params.id, 'contact id');
    const contact = await Contact.findByIdAndDelete(req.params.id);
    if (!contact) throw httpError(404, 'Contact not found');
    res.status(200).json({ message: 'Contact deleted successfully' });
  } catch (error) { next(error); }
};

module.exports = { createContact, getContacts, getContactById, updateContact, deleteContact };
