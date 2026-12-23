module.exports = {
  mobileNumber: process.env.MOBILE_NUMBER,
  // used only if the number has no account yet
  newCustomer: {
    fullName: process.env.FULL_NAME || '',
    email: process.env.EMAIL || '',
  },
  pickup: {
    city: process.env.CITY || 'Lahore',
    outlet: process.env.OUTLET || 'Johar Town-LHR',
  },
  product: {
    category: process.env.PRODUCT_CATEGORY || 'WOW DEALS',
    // empty = first product in the category
    name: process.env.PRODUCT_NAME || '',
  },
};
