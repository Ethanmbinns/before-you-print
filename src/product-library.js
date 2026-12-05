export const library = [
  {id:'tote',name:'Canvas tote',category:'Accessories',tone:'linen'},
  {id:'studio',name:'Studio 100 bottle',category:'Packaging',tone:'apricot'},
  {id:'shirt',name:'Classic T-shirt',category:'Apparel',tone:'mist'},
  {id:'mug',name:'Ceramic mug',category:'Drinkware',tone:'clay'},
  {id:'pouch',name:'Coffee pouch',category:'Packaging',tone:'mint'},
  {id:'notebook',name:'Cloth notebook',category:'Stationery',tone:'mist'},
  {id:'can',name:'Beverage can',category:'Drinkware',tone:'linen'},
  {id:'mailer',name:'Mailer box',category:'Packaging',tone:'clay'},
  {id:'cap',name:'Baseball cap',category:'Apparel',tone:'mint'},
  {id:'candle',name:'Candle jar',category:'Home',tone:'apricot'},
  {id:'flask',name:'Steel flask',category:'Drinkware',tone:'mist'},
  {id:'tube',name:'Cosmetic tube',category:'Packaging',tone:'mint'},
  {id:'coaster',name:'Cork coaster',category:'Home',tone:'linen'},
  {id:'carton',name:'Folding carton',category:'Packaging',tone:'apricot'},
  {id:'cup',name:'Takeaway cup',category:'Drinkware',tone:'clay'},
  {id:'soap',name:'Pump dispenser',category:'Packaging',tone:'mist'},
  {id:'tin',name:'Round tin',category:'Packaging',tone:'mint'},
  {id:'card',name:'Greeting card',category:'Stationery',tone:'linen'},
  {id:'camera',name:'Field camera',category:'Accessories',tone:'clay'},
  {id:'avocado',name:'Cut avocado',category:'Food',tone:'apricot'}
];
export const productById=new Map(library.map(item=>[item.id,item]));
