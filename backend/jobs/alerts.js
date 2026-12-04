const cron = require('node-cron');
const Property = require('../models/Property');
const SavedSearch = require('../models/SavedSearch');
const { sendMail } = require('../utils/emailService');

const matches = (p, f) =>
  (!f.city || f.city.toLowerCase() === p.city.toLowerCase()) &&
  (!f.listingType || f.listingType === p.listingType) &&
  (!f.propertyType || f.propertyType === p.propertyType) &&
  (!f.minPrice || p.price >= f.minPrice) &&
  (!f.maxPrice || p.price <= f.maxPrice) &&
  (!f.bhk?.length || f.bhk.includes(p.bhk));

// Every 10 minutes: email users whose saved search matches newly approved listings
module.exports = () => cron.schedule('*/10 * * * *', async () => {
  try {
    const fresh = await Property.find({ status: 'approved', alertsSent: false });
    if (!fresh.length) return;
    const searches = await SavedSearch.find({ emailAlerts: true }).populate('user', 'email name');
    for (const p of fresh) {
      for (const s of searches) {
        if (!s.user) continue;
        if (String(s.user._id) !== String(p.owner) && matches(p, s.filters)) {
          await sendMail(s.user.email, `New match: ${p.title}`,
            `<p>Hi ${s.user.name}, a new property matches your saved search "${s.name}".</p>
             <p><b>${p.title}</b> — ₹${p.price.toLocaleString('en-IN')} in ${p.city}</p>
             <a href="${process.env.CLIENT_URL}/property/${p._id}">View listing</a>`);
        }
      }
      p.alertsSent = true;
      await p.save();
    }
  } catch (e) { console.error('Alert job failed', e); }
});
