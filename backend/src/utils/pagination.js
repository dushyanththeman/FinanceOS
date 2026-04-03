function parsePagination(query, defaults = { page: 1, limit: 10 }) {
  const page = Math.max(1, parseInt(String(query.page || defaults.page), 10) || defaults.page);
  const limitRaw = parseInt(String(query.limit || defaults.limit), 10);
  const limit = Math.min(100, Math.max(1, limitRaw || defaults.limit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function buildMeta(total, page, limit) {
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
  };
}

module.exports = {
  parsePagination,
  buildMeta,
};
