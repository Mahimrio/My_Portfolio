import { MOMENTS } from '../../data/moments';
import ImageViewer from './ImageViewer';

const BASE = `${import.meta.env.BASE_URL}moments/`;

const ITEMS = MOMENTS.map((moment) => ({
  key: moment.id,
  title: moment.title,
  meta: `${moment.day} ${moment.month} · ${moment.host}`,
  description: moment.result,
  thumb: `${BASE}${moment.photo}`,
  original: `${BASE}full/${moment.photo}`,
}));

interface PhotoViewerProps {
  momentId: string;
  origin: HTMLElement | null;
  onShow: (momentId: string) => void;
}

/** The Moments photos at full size. */
const PhotoViewer = ({ momentId, origin, onShow }: PhotoViewerProps) => (
  <ImageViewer
    items={ITEMS}
    startKey={momentId}
    origin={origin}
    itemName="photo"
    thumbWidth={900}
    getPageSelector={(key) => `[data-moment="${CSS.escape(key)}"] img`}
    onShow={onShow}
  />
);

export default PhotoViewer;
