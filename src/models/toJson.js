// Every API response shows "id" instead of "_id", and hides internal fields
module.exports = {
  transform: (doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.password_hash;
    return ret;
  }
};