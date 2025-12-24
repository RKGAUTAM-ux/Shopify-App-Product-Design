import { json } from "@remix-run/node";
import { authenticate } from "../shopify.server.js";


export async function action({ request }) {
  const { admin } = await authenticate.admin(request);

  const body = await request.json();
  const { action: actionType, image } = body;

  if (actionType !== "UPLOAD_DESIGN") {
    return json({ error: "Invalid action" }, { status: 400 });
  }

  const base64 = image.replace(/^data:image\/png;base64,/, "");
  const buffer = Buffer.from(base64, "base64");

  const staged = await admin.graphql(
    `
    mutation stagedUploadsCreate($input:[StagedUploadInput!]!) {
      stagedUploadsCreate(input:$input){
        stagedTargets{
          url
          resourceUrl
          parameters{ name value }
        }
      }
    }
    `,
    {
      variables: {
        input: [
          {
            resource: "FILE",
            filename: "custom-design.png",
            mimeType: "image/png",
            httpMethod: "POST",
          },
        ],
      },
    }
  );

  const target = staged.data.stagedUploadsCreate.stagedTargets[0];

  const formData = new FormData();
  target.parameters.forEach((p) =>
    formData.append(p.name, p.value)
  );

  formData.append(
    "file",
    new Blob([buffer], { type: "image/png" })
  );

  await fetch(target.url, {
    method: "POST",
    body: formData,
  });

  const fileCreate = await admin.graphql(
    `
    mutation fileCreate($files:[FileCreateInput!]!) {
      fileCreate(files:$files){
        files{ url }
      }
    }
    `,
    {
      variables: {
        files: [
          {
            originalSource: target.resourceUrl,
            contentType: "IMAGE",
          },
        ],
      },
    }
  );

  return json({
    imageUrl: fileCreate.data.fileCreate.files[0].url,
  });
}
