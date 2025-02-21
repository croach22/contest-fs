"use server";

import { revalidatePath } from "next/cache";

export default async function revalidateCache(url: string) {
  revalidatePath(url);
}
