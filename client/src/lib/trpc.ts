import { createTRPCReact } from "@trpc/react-query";

/**
 * O servidor Express/tRPC em `server/` foi removido.
 * O front ainda referencia tRPC em vários pontos; substitua por chamadas HTTP à CellphoneEcommerce.API.
 * Tipagem provisória para o projeto compilar.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const trpc = createTRPCReact<any>();

export type RouterOutputs = Record<string, unknown>;
