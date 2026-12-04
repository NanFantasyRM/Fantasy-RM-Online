export function reviewChange(change, verifiedCredits = null) {
 const {field,before,after}=change;
 if(!Number.isFinite(before)||!Number.isFinite(after))return {status:'invalid_data'};
 if(after<0||(['level','stage'].includes(field)&&(!Number.isInteger(after)||after<1)))return {status:'invalid_value'};
 if(after<=before)return {status:'record_only'};
 if(!['gold','crystals','petCoins','stones'].includes(field))return {status:'record_only'};
 if(!Number.isFinite(verifiedCredits)||verifiedCredits<0)return {status:'unverified_change'};
 const unexplained=Math.max(0,after-before-verifiedCredits);
 return {status:unexplained>0?'review_required':'covered_by_verified_credits',unexplained};
}
