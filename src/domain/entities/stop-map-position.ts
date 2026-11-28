export type StopMapPosition = {
  id: string;
  stopId: string;
  routeId?: string;
  sequence?: number;
  latitude: number;
  longitude: number;
  sourceUrl?: string;
  approximate: boolean;
};
