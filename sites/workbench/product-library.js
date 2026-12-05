// Each entry describes a distinct editable product. The camera uses a photo
// sequence; the other products are rendered from geometry.
export const library = [
  {id:'tote',name:'Canvas tote',category:'Accessories',tone:'linen',width:.95},
  {id:'studio',name:'Studio 100 bottle',category:'Packaging',tone:'apricot',width:.82,y:-.15},
  {id:'shirt',name:'Classic T-shirt',category:'Apparel',tone:'mist',width:.84},
  {id:'mug',name:'Ceramic mug',category:'Drinkware',tone:'clay',width:.85},
  {id:'pouch',name:'Coffee pouch',category:'Packaging',tone:'mint',width:.92},
  {id:'notebook',name:'Cloth notebook',category:'Stationery',tone:'mist',width:1},
  {id:'can',name:'Beverage can',category:'Drinkware',tone:'linen',width:.75},
  {id:'mailer',name:'Mailer box',category:'Packaging',tone:'clay',width:1.12,y:-.03},
  {id:'cap',name:'Baseball cap',category:'Apparel',tone:'mint',width:.7,y:.20},
  {id:'candle',name:'Candle jar',category:'Home',tone:'apricot',width:1.05},
  {id:'flask',name:'Steel flask',category:'Drinkware',tone:'mist',width:.68},
  {id:'tube',name:'Cosmetic tube',category:'Packaging',tone:'mint',width:.75},
  {id:'coaster',name:'Cork coaster',category:'Home',tone:'linen',width:1.12},
  {id:'carton',name:'Folding carton',category:'Packaging',tone:'apricot',width:.85},
  {id:'cup',name:'Takeaway cup',category:'Drinkware',tone:'clay',width:.9},
  {id:'soap',name:'Pump dispenser',category:'Packaging',tone:'mist',width:.88,y:-.36},
  {id:'tin',name:'Round tin',category:'Packaging',tone:'mint',width:.92},
  {id:'card',name:'Greeting card',category:'Stationery',tone:'linen',width:1.12},
  {id:'camera',name:'Field camera',category:'Accessories',tone:'clay',photo:true},
  {id:'avocado',name:'Cut avocado',category:'Food',tone:'apricot',width:.5}
];
export const productById=new Map(library.map(item=>[item.id,item]));
