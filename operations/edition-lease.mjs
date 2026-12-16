// The connector's create-file or exact blob update is the atomic operation.
// No clock-based takeover while a GitHub job or scheduled owner is active.
export function claim({edition,lane,owner,now,prior=null,priorBlob=null,active}){
 if(!/^20\d\d-\d\d-\d\d$/.test(edition)||!['production','vault'].includes(lane)||
    !/^[a-zA-Z0-9_-]{12,128}$/.test(owner)||!Number.isSafeInteger(now)||active!==false)
    throw Error('Verify identity and exclude competing work first');
 if(prior===null?priorBlob!==null:(!/^[a-f0-9]{40}$/.test(priorBlob)||prior.edition!==edition||
    prior.lane!==lane||!Number.isFinite(Date.parse(prior.until))||
    (prior.owner!==owner&&Date.parse(prior.until)>now)))throw Error('Lease unavailable');
 return {path:'recovery/leases/'+edition+'-'+lane+'.json',sha:priorBlob,
  content:JSON.stringify({edition,lane,owner,until:new Date(now+15*60000).toISOString()})+'\n'};
}
