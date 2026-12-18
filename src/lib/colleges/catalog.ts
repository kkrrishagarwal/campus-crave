import type { CollegeRecord } from "@/types/college";

/**
 * Verified Indian college & multi-campus university directory.
 * Coordinates correspond to known campus centres; users can also search
 * live via Nominatim or adjust the campus pin on the interactive map.
 */
export const VERIFIED_COLLEGES: CollegeRecord[] = [
  {
    id: "col-iit-bombay",
    name: "Indian Institute of Technology Bombay",
    shortName: "IIT Bombay",
    universityAffiliation: "Autonomous Institute of National Importance",
    campuses: [
      {
        id: "camp-iitb-powai",
        collegeId: "col-iit-bombay",
        campusName: "Powai Main Campus",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400076",
        fullAddress: "Main Gate Rd, IIT Area, Powai, Mumbai, Maharashtra 400076",
        lat: 19.1334,
        lng: 72.9133,
        source: "verified-catalog",
      },
    ],
  },
  {
    id: "col-iit-delhi",
    name: "Indian Institute of Technology Delhi",
    shortName: "IIT Delhi",
    universityAffiliation: "Autonomous Institute of National Importance",
    campuses: [
      {
        id: "camp-iitd-hauzkhas",
        collegeId: "col-iit-delhi",
        campusName: "Hauz Khas Main Campus",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110016",
        fullAddress: "Hauz Khas, New Delhi, Delhi 110016",
        lat: 28.545,
        lng: 77.1926,
        source: "verified-catalog",
      },
      {
        id: "camp-iitd-sonipat",
        collegeId: "col-iit-delhi",
        campusName: "Sonipat Technopark Campus",
        city: "Sonipat",
        state: "Haryana",
        pincode: "131029",
        fullAddress: "Rajiv Gandhi Education City, Sonipat, Haryana 131029",
        lat: 28.9522,
        lng: 77.1016,
        source: "verified-catalog",
      },
    ],
  },
  {
    id: "col-bits-pilani",
    name: "Birla Institute of Technology and Science, Pilani",
    shortName: "BITS Pilani",
    universityAffiliation: "BITS Pilani Deemed University",
    campuses: [
      {
        id: "camp-bits-pilani",
        collegeId: "col-bits-pilani",
        campusName: "Pilani Campus",
        city: "Pilani",
        state: "Rajasthan",
        pincode: "333031",
        fullAddress: "Vidya Vihar, Pilani, Rajasthan 333031",
        lat: 28.3639,
        lng: 75.587,
        source: "verified-catalog",
      },
      {
        id: "camp-bits-hyderabad",
        collegeId: "col-bits-pilani",
        campusName: "Hyderabad Campus",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500078",
        fullAddress: "Jawahar Nagar, Shameerpet, Hyderabad, Telangana 500078",
        lat: 17.5449,
        lng: 78.5718,
        source: "verified-catalog",
      },
      {
        id: "camp-bits-goa",
        collegeId: "col-bits-pilani",
        campusName: "K. K. Birla Goa Campus",
        city: "Zuarinagar",
        state: "Goa",
        pincode: "403726",
        fullAddress: "NH 17B, Bypass Rd, Zuarinagar, Goa 403726",
        lat: 15.3911,
        lng: 73.8782,
        source: "verified-catalog",
      },
    ],
  },
  {
    id: "col-christ-blr",
    name: "Christ (Deemed to be University)",
    shortName: "Christ University",
    universityAffiliation: "Christ Deemed University",
    campuses: [
      {
        id: "camp-christ-central",
        collegeId: "col-christ-blr",
        campusName: "Bengaluru Central Campus (Hosur Road)",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560029",
        fullAddress: "Hosur Rd, Bhavani Nagar, S.G. Palya, Bengaluru, Karnataka 560029",
        lat: 12.9344,
        lng: 77.6062,
        source: "verified-catalog",
      },
      {
        id: "camp-christ-kengeri",
        collegeId: "col-christ-blr",
        campusName: "Kengeri Campus (Mysore Road)",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560074",
        fullAddress: "Kanmanike, Kumbalgodu, Mysore Rd, Bengaluru, Karnataka 560074",
        lat: 12.8631,
        lng: 77.4379,
        source: "verified-catalog",
      },
    ],
  },
  {
    id: "col-du",
    name: "University of Delhi",
    shortName: "Delhi University (DU)",
    universityAffiliation: "University of Delhi",
    campuses: [
      {
        id: "camp-du-north",
        collegeId: "col-du",
        campusName: "North Campus",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110007",
        fullAddress: "University Enclave, North Campus, New Delhi, Delhi 110007",
        lat: 28.6889,
        lng: 77.209,
        source: "verified-catalog",
      },
      {
        id: "camp-du-south",
        collegeId: "col-du",
        campusName: "South Campus (Benito Juarez Marg)",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110021",
        fullAddress: "Benito Juarez Marg, South Campus, New Delhi, Delhi 110021",
        lat: 28.5844,
        lng: 77.1636,
        source: "verified-catalog",
      },
    ],
  },
  {
    id: "col-iit-madras",
    name: "Indian Institute of Technology Madras",
    shortName: "IIT Madras",
    universityAffiliation: "Autonomous Institute of National Importance",
    campuses: [
      {
        id: "camp-iitm-guindy",
        collegeId: "col-iit-madras",
        campusName: "Guindy Campus",
        city: "Chennai",
        state: "Tamil Nadu",
        pincode: "600036",
        fullAddress: "Sardar Patel Rd, Adyar, Chennai, Tamil Nadu 600036",
        lat: 12.9915,
        lng: 80.2337,
        source: "verified-catalog",
      },
    ],
  },
  {
    id: "col-iiit-hyd",
    name: "International Institute of Information Technology Hyderabad",
    shortName: "IIIT Hyderabad",
    universityAffiliation: "IIIT Hyderabad Deemed University",
    campuses: [
      {
        id: "camp-iiith-gachibowli",
        collegeId: "col-iiit-hyd",
        campusName: "Gachibowli Campus",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500032",
        fullAddress: "Prof. CR Rao Rd, Gachibowli, Hyderabad, Telangana 500032",
        lat: 17.4455,
        lng: 78.3489,
        source: "verified-catalog",
      },
    ],
  },
  {
    id: "col-nitk",
    name: "National Institute of Technology Karnataka",
    shortName: "NITK Surathkal",
    universityAffiliation: "Institute of National Importance",
    campuses: [
      {
        id: "camp-nitk-surathkal",
        collegeId: "col-nitk",
        campusName: "Surathkal Campus",
        city: "Mangaluru",
        state: "Karnataka",
        pincode: "575025",
        fullAddress: "NH 66, Srinivasnagar, Surathkal, Mangaluru, Karnataka 575025",
        lat: 13.0108,
        lng: 74.7943,
        source: "verified-catalog",
      },
    ],
  },
];

export function searchVerifiedColleges(query: string): CollegeRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return VERIFIED_COLLEGES;

  return VERIFIED_COLLEGES.filter((col) => {
    const matchesCollege =
      col.name.toLowerCase().includes(q) ||
      col.shortName.toLowerCase().includes(q) ||
      col.universityAffiliation.toLowerCase().includes(q);
    const matchesCampus = col.campuses.some(
      (camp) =>
        camp.campusName.toLowerCase().includes(q) ||
        camp.city.toLowerCase().includes(q) ||
        camp.state.toLowerCase().includes(q) ||
        camp.pincode.includes(q)
    );
    return matchesCollege || matchesCampus;
  });
}
