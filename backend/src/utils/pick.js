/** Only the fields a person may set themselves: never userId, _id or the like. */
module.exports = (body, fields) =>
  Object.fromEntries(fields.filter((f) => body?.[f] !== undefined).map((f) => [f, body[f]]));
