/**
 * Bài tập thực tập: mặc định CHẶN máy tìm kiếm (SPEC NF-07) để bản sao không lẫn với site thật.
 * Chỉ bật lại khi đặt ALLOW_INDEXING=true lúc build (trang tĩnh đọc biến này lúc build).
 */
export const allowIndexing = process.env.ALLOW_INDEXING === "true";
