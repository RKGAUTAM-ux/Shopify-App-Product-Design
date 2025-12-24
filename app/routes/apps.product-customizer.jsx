import { json } from "@remix-run/node";

export async function loader() {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Product Customizer</title>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/fabric.js/5.3.0/fabric.min.js"></script>
  <style>
    body{margin:0;font-family:Arial;background:#f5f5f5}
    .wrapper{display:flex;gap:20px;padding:20px;max-width:1200px;margin:auto}
    .sidebar{width:280px;background:#fff;padding:15px;border-radius:8px}
    .canvas-area{flex:1;background:#fff;padding:20px;border-radius:8px;text-align:center}
    canvas{border:1px solid #ddd}
    button{padding:10px 16px;cursor:pointer}
  </style>
</head>
<body>
 <div class="wrapper">
  <div class="sidebar">
    <h3>Text</h3>
    <input id="text-input" placeholder="Enter text" style="width:100%">
    <br><br>
    <input type="color" id="text-color" value="#000000">
    <br><br>
    <input type="file" id="logo-upload">
  </div>

  <div class="canvas-area">
    <canvas id="designer-canvas" width="500" height="500"></canvas>
    <br><br>
    <button onclick="addToCart()">Add to cart</button>
  </div>
</div>

<script>
  const params = new URLSearchParams(location.search);
  const imageUrl = params.get("image");
  const variantId = params.get("variant");

  const canvas = new fabric.Canvas("designer-canvas");

  if(imageUrl){
    fabric.Image.fromURL(imageUrl, img=>{
      img.scaleToWidth(500);
      img.selectable=false;
      canvas.setBackgroundImage(img,canvas.renderAll.bind(canvas));
    },{crossOrigin:"anonymous"});
  }

  const textObj = new fabric.IText("Your Text",{left:150,top:200});
  canvas.add(textObj);

  document.getElementById("text-input").oninput=e=>{
    textObj.text=e.target.value;canvas.renderAll();
  };
  document.getElementById("text-color").oninput=e=>{
    textObj.fill=e.target.value;canvas.renderAll();
  };

  document.getElementById("logo-upload").onchange=e=>{
    const r=new FileReader();
    r.onload=f=>{
      fabric.Image.fromURL(f.target.result,img=>{
        img.scaleToWidth(150);
        canvas.add(img);
      });
    };
    r.readAsDataURL(e.target.files[0]);
  };

 function addToCart() {
  const image = canvas.toDataURL("image/png");

  fetch("/apps/product-customizer/upload-preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "UPLOAD_DESIGN",
      image
    })
  })
  .then(res => {
    if (!res.ok) throw new Error("Upload failed");
    return res.json();
  })
  .then(async data => {
    await fetch("/cart/add.js", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: Number(variantId),
        quantity: 1,
        properties: {
          "Customization Image": data.imageUrl
        }
      })
    });

    location.href = "/cart";
  })
  .catch(err => {
    alert("Customization upload failed");
    console.error(err);
  });
}


</script>
</body>
</html>
`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html",
      "Content-Security-Policy":
        "frame-ancestors https://*.myshopify.com https://shop.app;",
      "X-Frame-Options": "ALLOWALL",
    },
  });
}
