import { Commodity, HandlingRequirement, RequesterType, VehicleType } from '../../types';

export const COMMODITIES: { label: string; value: Commodity; icon: string }[] = [
  { label: 'Onions (प्याज)', value: 'ONIONS', icon: '🧅' },
  { label: 'Tomatoes (टमाटर)', value: 'TOMATOES', icon: '🍅' },
  { label: 'Potatoes (आलू)', value: 'POTATOES', icon: '🥔' },
  { label: 'Grains (अनाज)', value: 'GRAINS', icon: '🌾' },
  { label: 'Fertiliser (खाद)', value: 'FERTILISER', icon: '📦' },
];

export const REQUESTER_TYPES: { label: string; value: RequesterType }[] = [
  { label: 'Individual Farmer (किसान)', value: 'FARMER' },
  { label: 'Farmer Producer Org (FPO)', value: 'FPO' },
  { label: 'Local Trader (व्यापारी)', value: 'TRADER' },
  { label: 'Village Aggregator (एग्रीगेटर)', value: 'AGGREGATOR' },
];

export const HANDLING_REQUIREMENTS: { label: string; value: HandlingRequirement }[] = [
  { label: 'Standard Bag / Sack', value: 'STANDARD' },
  { label: 'Ventilated Produce Crate', value: 'VENTILATED' },
  { label: 'Moisture Protected Tarp', value: 'MOISTURE_PROTECTED' },
  { label: 'Rigid Produce Crating', value: 'CRATED' },
];

export const VEHICLE_TYPES: { label: string; value: VehicleType; defaultPayload: number }[] = [
  { label: 'Tata Ace / Mini Truck', value: 'MINI_TRUCK', defaultPayload: 1000 },
  { label: 'Pickup Truck (Bolero/D-Max)', value: 'PICKUP', defaultPayload: 1500 },
  { label: 'Three-Wheeler Cargo / Tempo', value: 'TEMPO', defaultPayload: 600 },
  { label: 'Tractor Trolley', value: 'TRACTOR_TROLLEY', defaultPayload: 3000 },
];

export const DEFAULT_DEMO_LOCATIONS = [
  { id: 'loc-nasik-mandi', code: 'NSK-MND', name: 'Nashik APMC Mandi', type: 'MANDI', latitude: 19.9975, longitude: 73.7898, region: 'Nashik Belt' },
  { id: 'loc-pimpalgaon-mandi', code: 'PMP-MND', name: 'Pimpalgaon Baswant APMC', type: 'MANDI', latitude: 20.1742, longitude: 73.9856, region: 'Nashik Belt' },
  { id: 'loc-niphad-village', code: 'NPH-VLG', name: 'Niphad Village Center', type: 'VILLAGE', latitude: 20.0886, longitude: 74.1086, region: 'Nashik Belt' },
  { id: 'loc-ozhar-farm', code: 'OZH-FRM', name: 'Ozhar Cooperative Farm', type: 'FARM', latitude: 20.1002, longitude: 73.9312, region: 'Nashik Belt' },
  { id: 'loc-dindori-farm', code: 'DND-FRM', name: 'Dindori Valley Farm Pool', type: 'FARM', latitude: 20.2036, longitude: 73.8344, region: 'Nashik Belt' },
  { id: 'loc-sinnar-mandi', code: 'SNR-MND', name: 'Sinnar Agricultural Sub-yard', type: 'MANDI', latitude: 19.8456, longitude: 74.0012, region: 'Nashik Belt' },
  { id: 'loc-yeola-village', code: 'YLA-VLG', name: 'Yeola Collection Post', type: 'VILLAGE', latitude: 20.0412, longitude: 74.4891, region: 'Nashik Belt' },
  { id: 'loc-satana-farm', code: 'STN-FRM', name: 'Satana Onion Growers Pool', type: 'FARM', latitude: 20.5912, longitude: 74.2045, region: 'Nashik Belt' },
];

export const DEMO_REGION = 'Nashik Agricultural Belt (Simulated)';
