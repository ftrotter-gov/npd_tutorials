// Keep the query paths and order in sync with the links in NPD FHIR Queries.
export const guides = {
  practitioner: [
    {
      heading: "Where does a practitioner work?",
      examples: [
        {
          id: "by-npi",
          title: "Find a practitioner by NPI",
          hint: "Replace 1275520710 with a National Provider Identifier (NPI). Use the returned practitioner’s id to look up their roles.",
          query: "Practitioner?identifier=http://hl7.org/fhir/sid/us-npi%7C1275520710",
        },
        {
          id: "active-roles",
          title: "Active roles and locations",
          hint: "Enter the FHIR ID after Practitioner/. Each active role can link to an organization and several practice locations. The two _include parameters bring those records into the same response.",
          query: "PractitionerRole?practitioner=Practitioner/1275520710&active=true&_include=PractitionerRole:organization&_include=PractitionerRole:location&_count=5",
        },
        {
          id: "location",
          title: "Read a location",
          hint: "Paste a location ID from a role after Location/ to see the full record for that practice site.",
          query: "Location/881c86bb-2818-4c8a-8012-299a34259c04",
        },
        {
          id: "at-location",
          title: "Practitioners at a location",
          hint: "Use the same location ID to find active roles at that site. Expand a role and match its practitioner reference to one of the included people.",
          query: "PractitionerRole?location=Location/881c86bb-2818-4c8a-8012-299a34259c04&active=true&_include=PractitionerRole:practitioner&_count=5",
        },
        {
          id: "with-roles",
          title: "Practitioner and linked roles",
          hint: "Search by NPI and use _revinclude to fetch roles that refer back to this practitioner. Check active on each role.",
          query: "Practitioner?identifier=http://hl7.org/fhir/sid/us-npi%7C1275520710&_revinclude=PractitionerRole:practitioner",
        },
      ],
    },
    {
      heading: "Search by name, specialty or place",
      examples: [
        {
          id: "by-name",
          title: "Search by name and state",
          hint: "Change family, given or address-state to find another practitioner. This example asks for up to three matches per page.",
          query: "Practitioner?family=Smith&given=Mary&address-state=MD&_count=3",
        },
        {
          id: "specialty",
          title: "Search by specialty",
          hint: "Find active cardiovascular disease roles and the practitioners who fill them. Replace 207RC0000X with another NUCC taxonomy code to change specialties.",
          query: "PractitionerRole?specialty=http://nucc.org/provider-taxonomy%7C207RC0000X&active=true&_include=PractitionerRole:practitioner&_count=5",
        },
        {
          id: "organizations",
          title: "Organizations by name",
          hint: "Find Johns Hopkins organizations in Maryland. Change the organization name or state. The characters %20 represent a space.",
          query: "Organization?name=Johns%20Hopkins&address-state=MD&_count=4",
        },
        {
          id: "organization-npi",
          title: "Organization by NPI",
          hint: "Replace 1003972530 with an organization’s NPI. Use the returned organization ID to look up roles or affiliations.",
          query: "Organization?identifier=http://hl7.org/fhir/sid/us-npi%7C1003972530",
        },
        {
          id: "at-organization",
          title: "Practitioners at an organization",
          hint: "Change the ID after Organization/ to find active roles for another organization. The response includes the practitioners in those roles.",
          query: "PractitionerRole?organization=Organization/1285826438&active=true&_include=PractitionerRole:practitioner&_count=5",
        },
        {
          id: "affiliations",
          title: "Organization affiliations",
          hint: "Search by the participating organization’s ID. Look at the organization reference on each affiliation to find the primary organization in the same response.",
          query: "OrganizationAffiliation?participating-organization=Organization/1003348327&_include=OrganizationAffiliation:primary-organization&_count=5",
        },
        {
          id: "zip",
          title: "Locations by ZIP code",
          hint: "Change 21287 to another ZIP code. The _count parameter limits how many matching locations appear on each page.",
          query: "Location?address-postalcode=21287&_count=2",
        },
      ],
    },
  ],
  payer: [
    {
      heading: "Electronic prior authorization",
      examples: [
        {
          id: "unitedhealthcare",
          title: "UnitedHealthcare prior authorization",
          hint: "Search for UnitedHealthcare Insurance Company by exact name and include its endpoints. The payer feed lists one address for submission (PAS) and documentation (DTR), and another for coverage requirements (CRD).",
          query: "Organization?name:exact=UNITEDHEALTHCARE%20INSURANCE%20COMPANY&_include=Organization:endpoint",
          payerFeed: {
            organization: "d28831a2-bdf3-5dfd-9f36-7fe36ec7dcca",
            source: "https://github.com/ftrotter-gov/CMSPayerEndpointSeed/blob/a05a41ae380d0831452ba76cfb2fabbd126ba0a1/payer_index_files/medicare_advantage/unitedhealthcare_insurance_company/unitedhealthcare_insurance_company_d28831a2-bdf3-5dfd-9f36-7fe36ec7dcca.well_known_payer.json#L66-L68",
            endpoints: [
              {
                address: "https://apigw.optum.com/oihub/fhirpriorauth/v1/fhirpa/R4/{payerId}/{lob}/",
                label: "PAS 1.2 and DTR 1.2 · Submission and documentation",
              },
              {
                address: "https://apigw.optum.com/oihub/fhirpriorauth/v1/cdsHooksServer/{payerId}/{lob}/api/cds-services",
                label: "CRD 1.1 · Coverage requirements",
              },
            ],
          },
        },
      ],
    },
    {
      heading: "One payer, three plans and their endpoints",
      examples: [
        {
          id: "aetna-texas",
          title: "Aetna Texas plans and endpoints",
          hint: "Find plans owned by Aetna Better Health of Texas. Both _include parameters bring the payer and the plans’ endpoints into one Bundle. Compare plan identifiers and endpoint references across the plans.",
          query: "InsurancePlan?owned-by=Organization/3f9af4c3-d735-5c9b-9674-33cdd1864d6b&_include=InsurancePlan:owned-by&_include=InsurancePlan:endpoint",
        },
        {
          id: "provider-endpoint",
          title: "Provider benefit check",
          hint: "Read the pharmacy benefit check endpoint advertised for providers in the Aetna Texas payer file. Compare its address with the member endpoint.",
          query: "Endpoint/1ca7eeea-7dd8-4be1-ab48-b99af9527a90",
        },
        {
          id: "member-endpoint",
          title: "Member benefit check",
          hint: "Read the pharmacy benefit check endpoint advertised for members in the Aetna Texas payer file. Check its address, connection type and status.",
          query: "Endpoint/83cc7f32-70f9-401b-844d-9c79a2c4052b",
        },
      ],
    },
    {
      heading: "Find the payer that owns a plan",
      examples: [
        {
          id: "plans",
          title: "Plans by name",
          hint: "Replace Aetna with a plan name. Use each plan’s ownedBy reference to find the corresponding payer organization in the response.",
          query: "InsurancePlan?name=Aetna&_include=InsurancePlan:owned-by&_count=2",
        },
        {
          id: "owner",
          title: "Payer and listed endpoints",
          hint: "Enter an organization ID in _id. This example starts with Aetna Health Inc. (TX) and includes the endpoints listed directly on the organization.",
          query: "Organization?_id=b1affe56-4f6e-59a1-893e-f611f1dd8b5b&_include=Organization:endpoint",
        },
        {
          id: "active-plans",
          title: "Active plans by payer",
          hint: "Replace the ID after Organization/ to list another payer’s active plans. Change _count to adjust the page size.",
          query: "InsurancePlan?owned-by=Organization/b1affe56-4f6e-59a1-893e-f611f1dd8b5b&status=active&_count=5",
        },
        {
          id: "contract",
          title: "Payer by CMS contract",
          hint: "Replace H4523 with another CMS contract ID. This example finds Aetna Health Inc. (TX) and its listed endpoints.",
          query: "Organization?identifier=https://directory.cms.gov/payer_identification_system/cms_contract_id%7CH4523&_include=Organization:endpoint",
        },
      ],
    },
    {
      heading: "Find and count endpoints",
      examples: [
        {
          id: "direct",
          title: "Active Direct endpoints",
          hint: "Find active endpoints for Direct messaging. Look at the address and managing organization of each result.",
          query: "Endpoint?connection-type=direct-project&status=active&_count=2",
        },
        {
          id: "fhir",
          title: "Active FHIR REST endpoints",
          hint: "Find active FHIR REST endpoints. Compare their addresses and connection types with the Direct example.",
          query: "Endpoint?connection-type=hl7-fhir-rest&status=active&_count=2",
        },
        {
          id: "direct-count",
          title: "Count Direct endpoints",
          hint: "Count Direct endpoints across all statuses. The server returns the total in Bundle.total and leaves out the individual records.",
          query: "Endpoint?connection-type=direct-project&_summary=count&_total=accurate",
        },
      ],
    },
  ],
};
