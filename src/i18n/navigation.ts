import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * Dùng các hàm này thay cho next/link và next/navigation để URL tự có tiền tố ngôn ngữ:
 *   <Link href="/o-to">  ->  /vi/o-to  hoặc  /en/o-to
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
