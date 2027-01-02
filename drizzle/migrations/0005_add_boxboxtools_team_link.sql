ALTER TABLE public.teams ADD COLUMN boxboxtools_team_id text;
ALTER TABLE public.teams ADD CONSTRAINT teams_boxboxtools_id_format CHECK (boxboxtools_team_id IS NULL OR (length(boxboxtools_team_id) BETWEEN 1 AND 128 AND boxboxtools_team_id ~ '^[A-Za-z0-9_-]+$'));
CREATE UNIQUE INDEX teams_boxboxtools_team_id_unique ON public.teams(boxboxtools_team_id) WHERE boxboxtools_team_id IS NOT NULL;
COMMENT ON COLUMN public.teams.boxboxtools_team_id IS 'Public stable Box Box Tools team identifier; one-to-one optional link.';

UPDATE public.drivers AS driver
SET boxboxtools_driver_id = links.boxboxtools_id
FROM (VALUES
  ('78c1e3ac-d9ff-4564-841a-aeaa11e3742c', '05838923-5607-4bec-a987-7a849320466c'),
  ('353c8de3-3d26-4f80-b9e2-ba716e35fa8d', '84347e16-fbda-42cd-96cc-afe113e99274'),
  ('dfc38493-cd0b-43b0-86d1-1ffb72686015', '75da2861-a031-4719-ade3-baaf6312e262'),
  ('8a47e433-bba6-4520-83c0-0a722b1cae15', '255ab737-9062-4e43-9802-1db70873f4cb'),
  ('134f5df3-fa6b-48bd-9760-d82f63a3208a', '4228780b-7146-4cf5-af05-637c800a2e15'),
  ('94762ff8-7bd8-4ba0-bc5c-88468d098540', 'ca84e334-01cb-4c7a-b185-76e67f59b90e'),
  ('8829621a-e95b-4209-933e-0c3f8635b310', 'bf8fac78-b394-4145-8f91-4347946ec63b'),
  ('c2432d72-f124-48b5-bd6e-7db30fbb8dc1', '4ce2d687-dcf8-4f25-b5bb-6fc7dc691b3c'),
  ('902c0b54-72fb-4d6e-9f59-2985de9e397a', '7ee3cdfd-7933-476b-b18a-3140cb0d0205'),
  ('c3045dcd-65e6-40c7-b204-244b3b08ed3d', '31075324-22ee-4492-8644-5e81b6aeaeea'),
  ('8c658388-24fc-47d3-bcf2-ffccc64af601', '0eccd739-379d-491d-81e2-d3a78a4677a0'),
  ('cae67ceb-d323-4fda-8316-3a52f29eb1d5', 'ef66bc9a-98e7-48fa-af78-0e8b67042228'),
  ('77d127c3-2d2f-4e33-b3ba-26d43a5895d0', 'dd11ddb5-0253-468a-8e74-0c0858a8c4d0'),
  ('4ddbff54-66a6-49d5-87c9-7d1cd2b60768', 'be30eb09-1499-4d15-8a82-bf04cf389e0e'),
  ('74c4d25e-9f15-4451-8319-30f7db5b0fd7', '65d81c47-afed-4cb4-a96e-2c37379a8738'),
  ('5880412a-4525-4524-94f3-13333bbf85c3', 'e3b8b68f-c6f8-492e-8af3-c69f7cff10f5'),
  ('9a351397-ea4e-4bee-a23b-04ffc7794342', 'e8137a73-5145-4be8-8f45-d3aefb8d4048'),
  ('6503b318-aef3-47b6-828d-3e7d0e8627e9', '4eb9827d-02cf-4393-ae4e-9e0d2b30898f'),
  ('1f5c698c-35ee-43fe-9444-8203df990d0a', 'b1a47c8e-61b0-438a-878b-09bddd33f123')
) AS links(id, boxboxtools_id)
WHERE driver.id = links.id::uuid;

UPDATE public.teams AS team
SET boxboxtools_team_id = links.boxboxtools_id
FROM (VALUES
  ('25d90d47-1e92-4edf-bcf8-382a47670a80', '9df902e1-e9cf-48ef-b650-2211592f0329'),
  ('6045221b-9e8a-49d6-99f5-3cb4624149c6', '3d3dc60f-53b0-4659-93c5-4ae464c05466'),
  ('6596f2dd-0664-4e41-a232-8b0a6fcbc6b8', '2e3b0349-de7d-492c-aab0-5458a708d004'),
  ('449efd20-c419-487e-a265-06e7ee235f35', '5f2f5ad7-9d2e-4bd7-b58e-78787c7dcfe2'),
  ('7e7ddb98-7d75-4d0a-9436-8ed7fe3ef502', 'fe6219d7-cdba-4ac6-935b-3a0cbc3f799d'),
  ('50afc75a-450a-408d-a1ef-6baf729187e5', '8b293786-208c-45fc-b2a7-68961bf8791d'),
  ('d71d2502-7a87-460e-9a60-124178edd919', 'a922aafe-340a-42be-a833-77f1aeb9f064'),
  ('8cce1193-5be9-4d56-aa1b-ee0394f316d3', '251185e2-43e6-4c46-a3ee-5b97ceafe9fa')
) AS links(id, boxboxtools_id)
WHERE team.id = links.id::uuid;
