import ImageKit from "imagekit";

console.log("ImageKit Environment Check:", {
  publicKeyExists: Boolean(process.env.IMAGEKIT_PUBLIC_KEY),
  privateKeyExists: Boolean(process.env.IMAGEKIT_PRIVATE_KEY),
  urlEndpointExists: Boolean(process.env.IMAGEKIT_URL_ENDPOINT),
});

const imagekit = new ImageKit({
  publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
  privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
  urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
});

export default imagekit;