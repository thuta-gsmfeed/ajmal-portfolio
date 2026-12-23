export type Connection = EventTarget & {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
};

export function getConnection(): Connection | undefined {
  return (navigator as Navigator & { connection?: Connection }).connection;
}

/** Smaller existing encodes also suit desktop visitors on limited bandwidth. */
export function preferSmallVideo(connection?: Pick<Connection, "downlink" | "saveData" | "effectiveType">) {
  return window.matchMedia("(max-width: 767px)").matches ||
    connection?.saveData === true ||
    ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "") ||
    (typeof connection?.downlink === "number" && connection.downlink < 5);
}
