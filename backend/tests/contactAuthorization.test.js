const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const { getContactById } = require('../controllers/contactController');

test('sales-rep contact detail authorization reuses the populated company assignment', async (t) => {
  const contactId = new mongoose.Types.ObjectId();
  const companyId = new mongoose.Types.ObjectId();
  const ownerId = new mongoose.Types.ObjectId();
  const contact = {
    _id: contactId,
    firstName: 'Test',
    lastName: 'Contact',
    companyId: { _id: companyId, name: 'Assigned company', assignedTo: ownerId }
  };
  let responseStatus;
  let responseBody;

  t.mock.method(Contact, 'findById', (id) => {
    assert.equal(String(id), String(contactId));
    return {
      populate(path, projection) {
        assert.equal(path, 'companyId');
        assert.match(projection, /\bassignedTo\b/);
        return Promise.resolve(contact);
      }
    };
  });
  t.mock.method(Company, 'findOne', async () => {
    assert.fail('authorization should not issue a second company lookup');
  });

  await getContactById({
    params: { id: String(contactId) },
    user: { _id: ownerId, role: 'sales_rep' }
  }, {
    status(status) { responseStatus = status; return this; },
    json(body) { responseBody = body; return this; }
  }, (error) => { throw error; });

  assert.equal(responseStatus, 200);
  assert.equal(responseBody.data.firstName, contact.firstName);
  assert.equal(responseBody.data.companyId.name, contact.companyId.name);
  assert.equal(responseBody.data.companyId.assignedTo, undefined, 'authorization-only company ownership is not added to the API response');
});
