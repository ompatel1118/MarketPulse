require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Company = require('../models/Company');
const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Activity = require('../models/Activity');
const { getDemoSeedPassword } = require('../config/demoSeedConfig');

const seedDemo = async () => {
  try {
    const password = getDemoSeedPassword();
    await connectDB();
    const hashedPassword = await bcrypt.hash(password, 10);
    const roleUsers = {};

    for (const role of ['admin', 'sales_manager', 'sales_rep', 'marketing_manager']) {
      const email = `${role}@marketpulse.demo`;
      let user = await User.findOne({ email });
      if (!user) {
        user = await User.create({ name: role.replace('_', ' ').toUpperCase(), email, password: hashedPassword, role, isActive: true });
      } else {
        user.role = role;
        user.isActive = true;
        await user.save();
      }
      roleUsers[role] = user;
    }

    const companiesData = [
      ['Royal Gems Co', 'Jewellery', 'Mumbai', 'Large', 'Prospect'],
      ['Diamond Crown', 'Jewellery', 'Surat', 'Large', 'Customer'],
      ['Golden Loom', 'Fashion Jewellery', 'Jaipur', 'Medium', 'Prospect'],
      ['Pearl Palace', 'Jewellery', 'Delhi', 'Medium', 'Prospect'],
      ['Silver Arc', 'Silver Jewellery', 'Ahmedabad', 'Small', 'Inactive'],
      ['Emerald House', 'Jewellery', 'Bangalore', 'Medium', 'Customer'],
      ['Ruby Stone', 'Gemstones', 'Hyderabad', 'Small', 'Prospect'],
      ['Lotus Ornaments', 'Fashion Jewellery', 'Pune', 'Small', 'Prospect']
    ];

    for (let i = 0; i < companiesData.length; i += 1) {
      const [name, industry, location, size, status] = companiesData[i];
      let company = await Company.findOne({ name });
      if (!company) {
        company = await Company.create({
          name,
          website: `https://example.com/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          industry,
          location,
          employeeCount: 20 + i * 15,
          annualRevenue: 1000000 + i * 500000,
          size,
          status,
          intentScore: i * 10,
          assignedTo: roleUsers.sales_rep._id
        });
      }

      const contact = await Contact.findOne({ companyId: company._id, email: `contact${i + 1}@example.com` });
      if (!contact) {
        await Contact.create({
          firstName: `Contact${i + 1}`,
          lastName: 'Demo',
          email: `contact${i + 1}@example.com`,
          phone: `900000000${i}`,
          designation: 'Purchasing Manager',
          companyId: company._id
        });
      }

      const lead = await Lead.findOne({ title: `${name} Opportunity`, companyId: company._id });
      if (!lead) {
        await Lead.create({
          title: `${name} Opportunity`,
          companyId: company._id,
          assignedTo: roleUsers.sales_rep._id,
          status: i % 3 === 0 ? 'Converted' : 'New',
          estimatedValue: 50000 + i * 25000,
          source: i % 2 === 0 ? 'Website' : 'Manual',
          createdBy: roleUsers.sales_manager._id
        });
      }
    }

    const firstCompany = await Company.findOne({ name: 'Royal Gems Co' });
    if (firstCompany) {
      for (const eventType of ['homepage_visit', 'product_visit', 'pricing_visit', 'brochure_download']) {
        const eventKey = `demo-${firstCompany._id}-${eventType}`;
        if (!(await Activity.findOne({ eventKey }))) {
          await Activity.create({ companyId: firstCompany._id, visitorId: 'demo-visitor', eventType, sessionId: 'demo-session', eventKey, scoreAwarded: { homepage_visit: 5, product_visit: 10, pricing_visit: 20, brochure_download: 15 }[eventType], occurredAt: new Date() });
        }
      }
    }

    console.log('Demo data seeded');
  } catch (error) {
    console.error(`Demo seeding failed (${error.name || 'Error'})`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
} 

if (require.main === module) seedDemo();
module.exports = seedDemo;
