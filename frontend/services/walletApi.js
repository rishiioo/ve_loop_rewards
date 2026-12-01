import { request } from "./apiClient";

export const getWallet = async () => (await request("/api/wallet")).data;
