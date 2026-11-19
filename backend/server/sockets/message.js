function parseMessage(data) {
  let msg;
  try {
    msg = JSON.parse(data.toString());
  } catch (e) {
    return null;
  }

  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    return null;
  }

  return msg;
}

module.exports = {
  parseMessage,
};
