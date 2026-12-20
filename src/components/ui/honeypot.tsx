/**
 * Ô bẫy bot cho form công khai (SPEC §6.9): người thật không thấy và không tab tới được, bot điền vào thì API
 * bỏ qua yêu cầu nhưng vẫn trả thành công.
 */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Website
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}
