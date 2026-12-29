# Payer queries

[All tutorials](../README.md#documentation-index) · [Practitioner queries](Practitioner%20Queries.md)

[Edit and run the payer examples in your browser](https://ftrotter-gov.github.io/npd_tutorials/#payer)

## UnitedHealthcare prior authorization

**[Try the UnitedHealthcare search](https://ftrotter-gov.github.io/npd_tutorials/#payer/unitedhealthcare)** · [Open the FHIR Bundle](https://directory.cms.gov/fhir/Organization?name:exact=UNITEDHEALTHCARE%20INSURANCE%20COMPANY&_include=Organization:endpoint)

Which address should a provider use to submit a prior authorization request?
Search for the payer by its exact legal name. The `_include` parameter brings
the organization's referenced endpoints into the same response.

```bash
curl -fsS -G 'https://directory.cms.gov/fhir/Organization' \
  -H 'Accept: application/fhir+json' \
  -H 'Prefer: handling=strict' \
  --data 'name:exact=UNITEDHEALTHCARE%20INSURANCE%20COMPANY' \
  --data '_include=Organization:endpoint'
```

When checked, one organization matched and the directory included four
endpoints. **Two addresses cover three advertised prior authorization
capabilities.** The [UnitedHealthcare payer feed](https://github.com/ftrotter-gov/CMSPayerEndpointSeed/blob/a05a41ae380d0831452ba76cfb2fabbd126ba0a1/payer_index_files/medicare_advantage/unitedhealthcare_insurance_company/unitedhealthcare_insurance_company_d28831a2-bdf3-5dfd-9f36-7fe36ec7dcca.well_known_payer.json#L66-L68)
supplies the labels and versions shown first in **Overview**. In **JSON**,
both records have the name `FHIR API`. Match each `Endpoint.address` to the
feed to see which service it represents.

| What the provider needs to do | Key in the payer feed |
| --- | --- |
| Submit a request using Prior Authorization Support (PAS) | `davinci_pas_submission_endpoint#1.2` |
| Get forms using Documentation Templates and Rules (DTR) | `davinci_dtr_qpackage_endpoint#1.2` |
| Check requirements using Coverage Requirements Discovery (CRD) | `davinci_crd_hook_endpoint#1.1` |

**PAS and DTR share this address**

```text
https://apigw.optum.com/oihub/fhirpriorauth/v1/fhirpa/R4/{payerId}/{lob}/
```

**CRD uses a separate address**

```text
https://apigw.optum.com/oihub/fhirpriorauth/v1/cdsHooksServer/{payerId}/{lob}/api/cds-services
```

The addresses contain `{payerId}` and `{lob}` placeholders. This query only
reads the public directory. It does not submit an authorization request.

## One payer, three plans and their endpoints

**[Run the Aetna Better Health of Texas Bundle query](https://directory.cms.gov/fhir/InsurancePlan?owned-by=Organization/3f9af4c3-d735-5c9b-9674-33cdd1864d6b&_include=InsurancePlan:owned-by&_include=InsurancePlan:endpoint)**

This example starts with the payer's Organization ID
`3f9af4c3-d735-5c9b-9674-33cdd1864d6b`. It matches the Federated Payer
Identifier (FPI) in the [Medicare Advantage seed file](https://github.com/ftrotter-gov/CMSPayerEndpointSeed/blob/main/payer_index_files/medicare_advantage/aetna_better_health_of_texas_inc/aetna_better_health_of_texas_inc_3f9af4c3-d735-5c9b-9674-33cdd1864d6b.well_known_payer.json).
Search for plans owned by this organization, then ask the server to include
each plan's owner and endpoints in the same response.

```bash
curl -fsS -G 'https://directory.cms.gov/fhir/InsurancePlan' \
  -H 'Accept: application/fhir+json' \
  -H 'Prefer: handling=strict' \
  --data 'owned-by=Organization/3f9af4c3-d735-5c9b-9674-33cdd1864d6b' \
  --data '_include=InsurancePlan:owned-by' \
  --data '_include=InsurancePlan:endpoint'
```

To try another payer, replace the ID after `Organization/`. The filter
selects plans by owner. It does not restrict the response to a particular
contract or line of business.

### What came back?

The response was one FHIR `searchset` Bundle with **16 entries** and no
next page when checked.

| Resource | Entries | How to identify it |
| --- | ---: | --- |
| `InsurancePlan` | 3 | The matches were Aetna Medicare Dual Care plans `H8597-001`, `H8597-002` and `H8597-003`. |
| `Organization` | 1 | All three plans named Aetna Better Health of Texas Inc. as their owner. |
| `Endpoint` | 12 | All three plans referenced the same 12 included records. |

The plans share a name. Use `InsurancePlan.identifier[].value` to select
a plan, then follow its references.

1. Match `ownedBy.reference` to `Organization/{id}` in the Bundle.
2. Match each `endpoint[].reference` to `Endpoint/{id}`. Read the
   `address`, `connectionType` and `status` on each matching record.
3. Compare the addresses with the [advertised services in the seed file](https://github.com/ftrotter-gov/CMSPayerEndpointSeed/blob/main/payer_index_files/medicare_advantage/aetna_better_health_of_texas_inc/aetna_better_health_of_texas_inc_3f9af4c3-d735-5c9b-9674-33cdd1864d6b.well_known_payer.json#L117-L137).
   The payer lists separate pharmacy benefit checks for providers and members.

| Who is checking benefits? | Key in the payer file | FHIR record |
| --- | --- | --- |
| Clinician on behalf of a patient | `carin_rtpbc_provider_endpoint#1.0` | [Provider Endpoint](https://directory.cms.gov/fhir/Endpoint/1ca7eeea-7dd8-4be1-ab48-b99af9527a90) |
| Member checking their own benefits | `carin_rtpbc_member_endpoint#1.0` | [Member Endpoint](https://directory.cms.gov/fhir/Endpoint/83cc7f32-70f9-401b-844d-9c79a2c4052b) |

The payer's own `endpoint[]` listed the same 12 records in this example.
For another payer, plans can reference different sets. Use the selected
plan's references to determine which endpoints belong to it.

## Find the payer that owns a plan

Start here if you know a plan name or CMS contract number. These examples
use **Aetna Health Inc. (TX)** and contract `H4523`. This is a different
payer from Aetna Better Health of Texas in the previous example.

Open a link to run it, or append the path to `https://directory.cms.gov/fhir/`
and send a GET request.

| Run a query | Path after `/fhir/` |
| --- | --- |
| [Find plans by name and include their owners](https://directory.cms.gov/fhir/InsurancePlan?name=Aetna&_include=InsurancePlan:owned-by&_count=2) | `InsurancePlan?name=Aetna&_include=InsurancePlan:owned-by&_count=2` |
| [Get one owner and its listed endpoints](https://directory.cms.gov/fhir/Organization?_id=b1affe56-4f6e-59a1-893e-f611f1dd8b5b&_include=Organization:endpoint) | `Organization?_id=b1affe56-4f6e-59a1-893e-f611f1dd8b5b&_include=Organization:endpoint` |
| [List that owner’s active plans](https://directory.cms.gov/fhir/InsurancePlan?owned-by=Organization/b1affe56-4f6e-59a1-893e-f611f1dd8b5b&status=active&_count=5) | `InsurancePlan?owned-by=Organization/b1affe56-4f6e-59a1-893e-f611f1dd8b5b&status=active&_count=5` |
| [Start with CMS contract H4523 and include the payer’s endpoints](https://directory.cms.gov/fhir/Organization?identifier=https://directory.cms.gov/payer_identification_system/cms_contract_id%7CH4523&_include=Organization:endpoint) | `Organization?identifier=https://directory.cms.gov/payer_identification_system/cms_contract_id%7CH4523&_include=Organization:endpoint` |

The name search returned two plans with different owners when checked.
Plan `H4523-044` pointed to `Organization/b1affe56-4f6e-59a1-893e-f611f1dd8b5b`.
The next two queries use that ID. An owner can have several contracts,
so check the plan identifier even when the payer is known.

In the contract query, `%7C` encodes the separator between the identifier
system and the contract number. Replace `H4523` to search for another contract.

## Find and count endpoints

These searches cover the entire directory. Use the [plan query above](#one-payer-three-plans-and-their-endpoints)
to limit the endpoints to those referenced by a payer's plans.

| Run a query | Path after `/fhir/` |
| --- | --- |
| [Sample active Direct endpoints](https://directory.cms.gov/fhir/Endpoint?connection-type=direct-project&status=active&_count=2) | `Endpoint?connection-type=direct-project&status=active&_count=2` |
| [Sample active FHIR REST endpoints](https://directory.cms.gov/fhir/Endpoint?connection-type=hl7-fhir-rest&status=active&_count=2) | `Endpoint?connection-type=hl7-fhir-rest&status=active&_count=2` |
| [Count Direct endpoints across all statuses](https://directory.cms.gov/fhir/Endpoint?connection-type=direct-project&_summary=count&_total=accurate) | `Endpoint?connection-type=direct-project&_summary=count&_total=accurate` |

Read `Endpoint.connectionType.code`, `status` and `address` together.
The count query returns `Bundle.total` for matching Endpoint records.
Several records can share an address.

## Read a search response

- `entry[].search.mode` is `match` for records selected by the search and
  `include` for related records. In the UnitedHealthcare search the payer
  is the match. In the Aetna Texas plan search the three plans are matches.
- `_count` limits matches per page. Follow `Bundle.link[]` entries with
  `relation` equal to `next` until there are no more pages. A missing
  `total` does not mean zero.
- Check for `OperationOutcome` warnings even on HTTP 200. Each example
  command requests strict handling so an unsupported parameter is easier
  to spot.

Examples checked against the live directory on 29 December 2026 UTC.
Records and counts may change. See the [CMS FHIR R4 CapabilityStatement](https://directory.cms.gov/fhir/metadata)
and [FHIR R4 search](https://hl7.org/fhir/R4/search.html).
