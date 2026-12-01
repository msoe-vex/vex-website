import donorsData from "./donors.json";

export interface Donor {
    alt: string;
    img: string;
    link: string;
}

export const donors: Donor[] = donorsData;

export default donors;
