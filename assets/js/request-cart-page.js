(function(){'use strict';
var cart=window.SMOrderCart,target=document.getElementById('request-items'),
totals=document.getElementById('request-totals'),next=document.getElementById('request-next'),
message=document.getElementById('request-message');
if(!cart||!target)return;
function render(){
 target.replaceChildren();
 var list=cart.read();next.hidden=list.length===0;
 if(!list.length){target.textContent='Your cart is empty.';totals.textContent='Add Pakistan or global products to start your request.';return}
 list.forEach(function(r){
  var box=document.createElement('div');box.className='row';
  var name=document.createElement('strong');name.textContent=r.name;
  var meta=document.createElement('p');var options=(r.attributes||[]).map(function(a){return a.attribute+': '+a.value;}).join(', ');meta.textContent=r.sku+' · '+(r.type==='cj'?'Global':'Pakistan')+(r.vname?' · Variant: '+r.vname:'')+(options?' · '+options:'')+' · '+(r.unit===null?'Quote required':r.currency+' '+r.unit.toFixed(2))+' per unit (subject to final confirmation)';
  var control=document.createElement('div');control.className='controls';
  var qty=document.createElement('input');qty.type='number';qty.min=1;qty.max=99;qty.step=1;qty.value=r.qty;
  qty.setAttribute('aria-label','Quantity for '+r.name);
  qty.addEventListener('change',function(){var response=cart.quantity(cart.key(r),Number(qty.value));if(!response.ok)message.textContent=response.message;render()});
  var remove=document.createElement('button');remove.type='button';remove.className='secondary';remove.textContent='Remove';
  remove.addEventListener('click',function(){cart.remove(cart.key(r));render()});
  control.append(qty,remove);box.append(name,meta,control);target.append(box);
 });
 var t=cart.totals();
 var text=[];
 if(t.local.unpricedOptionCount)text.push('Pakistan items: '+t.local.unpricedOptionCount+' option(s) need a price.');
 else if(t.local.subtotal>0)text.push('Pakistan items: PKR '+t.local.subtotal.toFixed(2)+' + delivery '+(t.local.shippingEstimate?'PKR '+t.local.shippingEstimate.toFixed(2):'free')+' = PKR '+t.local.totalEstimate.toFixed(2)+'.');
 if(list.some(function(r){return r.type==='cj'}))text.push('Global items: USD '+t.cj.productSubtotalEstimate.toFixed(2)+' estimated, before shipping and taxes.'+(t.cj.unpricedOptionCount?' '+t.cj.unpricedOptionCount+' option(s) need a price.':''));
 text.push('The final total is confirmed before you pay.');
 totals.textContent=text.join(' ');
}
document.addEventListener('sm:order-cart-changed',render);render();
})();