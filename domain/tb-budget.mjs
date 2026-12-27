import {findTbComponent} from './tb-confirmation.mjs';

export {findTbComponent};

export async function findBudgetComponent(client,{tripId,sourceKind,sourceId}){
  const proposalComponent=await findTbComponent(client,{tripId,sourceKind,sourceId});
  if(proposalComponent)return {componentId:proposalComponent,kind:'proposal'};
  const {data,error}=await client.from('trip_standalone_component_links')
    .select('component_id')
    .eq('trip_id',tripId)
    .eq('source_kind',sourceKind)
    .eq('source_id',sourceId)
    .maybeSingle();
  if(error)throw error;
  return data?.component_id?{componentId:data.component_id,kind:'standalone'}:null;
}

export async function ensureStandaloneBudgetComponent(client,{tripId,sourceKind,sourceId}){
  const {data,error}=await client.rpc('ensure_trip_standalone_component_v1',{
    p_trip_id:tripId,p_source_kind:sourceKind,p_source_id:sourceId
  });
  if(error)throw error;
  return data;
}

export function linesToItems(value){
  return String(value||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).slice(0,20);
}

export async function loadComponentCost(client,{tripId,componentId}){
  if(!componentId)return null;
  const {data,error}=await client.from('trip_component_costs')
    .select('trip_id,component_id,source_kind,source_id,expected_amount,confirmed_amount,currency,expected_quality,verified_at,confirmed_at,scope,unknown_required_costs,excluded_costs,evidence_document_id,revision,updated_at')
    .eq('trip_id',tripId).eq('component_id',componentId).maybeSingle();
  if(error)throw error;
  return data||null;
}

export async function saveComponentCost(client,{
  tripId,componentId,expectedRevision=0,expectedAmount=null,confirmedAmount=null,currency=null,
  expectedQuality='unknown',verifiedAt=null,scope={},unknownRequiredCosts=[],excludedCosts=[],
  evidenceDocumentId=null,operationId=crypto.randomUUID()
}){
  const {data,error}=await client.rpc('set_trip_component_cost_v1',{
    p_trip_id:tripId,p_component_id:componentId,p_expected_revision:expectedRevision,p_operation_id:operationId,
    p_expected_amount:expectedAmount,p_confirmed_amount:confirmedAmount,p_currency:currency||null,
    p_expected_quality:expectedQuality,p_verified_at:verifiedAt,p_scope:scope||{},
    p_unknown_required_costs:unknownRequiredCosts||[],p_excluded_costs:excludedCosts||[],
    p_evidence_document_id:evidenceDocumentId||null
  });
  if(error)throw error;
  return data;
}

export async function confirmComponentWithCost(client,{
  tripId,componentId,expectedUpdatedAt,expectedEvidenceDocumentId=null,evidenceDocumentId=null,evidenceRole=null,
  costExpectedRevision=0,expectedAmount=null,confirmedAmount=null,currency=null,expectedQuality='unknown',
  verifiedAt=null,scope={},unknownRequiredCosts=[],excludedCosts=[],costEvidenceDocumentId=null,
  operationId=crypto.randomUUID()
}){
  const {data,error}=await client.rpc('confirm_trip_component_with_cost_v1',{
    p_trip_id:tripId,p_component_id:componentId,p_expected_updated_at:expectedUpdatedAt,p_operation_id:operationId,
    p_expected_evidence_document_id:expectedEvidenceDocumentId||null,p_evidence_document_id:evidenceDocumentId||null,
    p_evidence_role:evidenceRole||null,p_cost_expected_revision:costExpectedRevision,
    p_expected_amount:expectedAmount,p_confirmed_amount:confirmedAmount,p_currency:currency||null,
    p_expected_quality:expectedQuality,p_verified_at:verifiedAt,p_scope:scope||{},
    p_unknown_required_costs:unknownRequiredCosts||[],p_excluded_costs:excludedCosts||[],
    p_cost_evidence_document_id:costEvidenceDocumentId||null
  });
  if(error)throw error;
  return data;
}

export async function loadBudget(client,tripId){
  const {data,error}=await client.rpc('get_trip_budget_v1',{p_trip_id:tripId});
  if(error)throw error;
  return data;
}

export async function saveBudgetSettings(client,{tripId,expectedRevision=0,targetAmount=null,maximumAmount=null,currency=null,operationId=crypto.randomUUID()}){
  const {data,error}=await client.rpc('set_trip_budget_settings_v1',{
    p_trip_id:tripId,p_expected_revision:expectedRevision,p_operation_id:operationId,
    p_target_amount:targetAmount,p_maximum_amount:maximumAmount,p_currency:currency||null
  });
  if(error)throw error;
  return data;
}

// A purchase only changes presentation. Expenses retain their original service keys.
export async function savePurchase(db, tripId, bookings, separate = false) {
  if (bookings.length < (separate ? 1 : 2)) return false;
  const purchase_id = separate ? null : crypto.randomUUID();
  const rows = bookings.map(({kind,id}) => ({trip_id:tripId,kind,booking_id:id,purchase_id}));
  const {error} = await db.from('trip_budget_purchases').upsert(rows,{onConflict:'trip_id,kind,booking_id'});
  if (error) throw error;
  return true;
}

// Capture the cost revision before editing. Creating a standalone link waits until Save.
export async function readBookingPrice(client,tripId,row) {
  const source={tripId,sourceKind:row.kind,sourceId:row.id};
  const link=await findBudgetComponent(client,source);
  const componentId=link?.componentId;
  const cost=await loadComponentCost(client,{tripId,componentId});
  return {source,componentId,cost};
}

export async function editBookingPrice(client,{source,componentId,cost},amount,currency,confirmEstimate=false) {
  if (!componentId) componentId=(await ensureStandaloneBudgetComponent(client,source)).component_id;
  if (!componentId) throw Error('Missing component');
  // Keep the original estimate alongside a confirmed cost only in the same currency.
  const estimated=!confirmEstimate && cost?.confirmed_amount==null && cost?.expected_amount!=null;
  const retain=amount!=null && !estimated && cost?.currency===currency;
  const scope={...cost?.scope};
  if(amount==null||estimated)delete scope.budget_purchase_v1;
  return saveComponentCost(client,{
    tripId:source.tripId,componentId,expectedRevision:cost?.revision??0,
    expectedAmount:estimated?amount:retain?cost.expected_amount:null,
    expectedQuality:estimated && amount!=null?'estimated':retain?cost.expected_quality:'unknown',
    verifiedAt:retain?cost.verified_at:null,confirmedAmount:estimated?null:amount,
    currency:amount==null?null:currency,scope,
    evidenceDocumentId:cost?.evidence_document_id,unknownRequiredCosts:cost?.unknown_required_costs,
    excludedCosts:cost?.excluded_costs
  });
}


// Persist only the scope on the already-confirmed component. No price,
// receipt, passenger, exclusion or evidence is rewritten or fabricated.
export async function savePurchasePriceScope(client,snapshot,members){
  const {source,componentId,cost}=snapshot;
  if(!componentId || cost?.confirmed_amount==null)throw Error('Confirmed purchase price required');
  const scope={...cost.scope};
  if(members==null)delete scope.budget_purchase_v1;
  else {
    const key=source.sourceKind+'|'+source.sourceId;
    if(members.length<2||members.length>100||new Set(members).size!==members.length||!members.includes(key))
      throw Error('Invalid purchase members');
    scope.budget_purchase_v1={members:[...members].sort()};
  }
  return saveComponentCost(client,{
    tripId:source.tripId,componentId,expectedRevision:cost.revision,
    expectedAmount:cost.expected_amount,confirmedAmount:cost.confirmed_amount,currency:cost.currency,
    expectedQuality:cost.expected_quality,verifiedAt:cost.verified_at,scope,
    unknownRequiredCosts:cost.unknown_required_costs,excludedCosts:cost.excluded_costs,
    evidenceDocumentId:cost.evidence_document_id
  });
}
