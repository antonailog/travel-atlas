// 外部链接和高清地图维持原地址，列表和地图圆点使用各自的预览图。
const publishedPhoto = /^(https:\/\/antonailog\.com\/more\/travel\/media\/)(p-[0-9a-f]{20}\.webp)$/;
export const previewPhoto = (src: string) => src.replace(publishedPhoto, "$1preview-v1/$2");
export const pinPhoto = (src: string) => src.replace(publishedPhoto, "$1pin-v1/$2");
