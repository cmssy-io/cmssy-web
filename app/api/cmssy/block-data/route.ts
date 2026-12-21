import { createCmssyBlockDataRoute } from "@cmssy/next/server";
import { blocks } from "@/cmssy/blocks";
import { cmssy } from "@/cmssy/config";

export const POST = createCmssyBlockDataRoute(cmssy, blocks);
