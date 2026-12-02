export interface CourseCoverAsset {
  src: string
  alt: string
}

const COURSE_PHOTO_LIBRARY: readonly CourseCoverAsset[] = [
  {
    src: '/assets/photos/course-networks.jpg',
    alt: 'Rack-mounted Ethernet switches and patch panels in a network lab',
  },
  {
    src: '/assets/photos/course-security.jpg',
    alt: 'Server room rack infrastructure corridor',
  },
  {
    src: '/assets/photos/course-algorithms.jpg',
    alt: 'Applied mathematics lecture blackboard',
  },
  {
    src: '/assets/photos/course-optimization.jpg',
    alt: 'Engineering drafting hall and technical tables',
  },
  {
    src: '/assets/photos/course-hardware.jpg',
    alt: 'Printed circuit board and electronic hardware components',
  },
  {
    src: '/assets/photos/course-electronics.jpg',
    alt: 'Digital oscilloscope and multimeter measurement bench',
  },
  {
    src: '/assets/photos/course-programming.jpg',
    alt: 'Computer workstation monitor and keyboard on an engineering desk',
  },
  {
    src: '/assets/photos/course-textbooks.jpg',
    alt: 'Row of academic reference books on a library shelf',
  },
]

export function resolveCourseCover(code: string, title: string, courseId: number): CourseCoverAsset {
  const hay = `${code} ${title}`.toLowerCase()
  if (hay.includes('security') || hay.includes('crypto')) return COURSE_PHOTO_LIBRARY[1]
  if (hay.includes('network') || hay.includes('telecom') || hay.includes('http') || hay.includes('protocol')) {
    return COURSE_PHOTO_LIBRARY[0]
  }
  if (hay.includes('algorithm') || hay.includes('prob') || hay.includes('math')) {
    return COURSE_PHOTO_LIBRARY[2]
  }
  if (hay.includes('optim') || hay.includes('least squares') || hay.includes('linear')) {
    return COURSE_PHOTO_LIBRARY[3]
  }
  if (hay.includes('arch') || hay.includes('hardware') || hay.includes('micro') || hay.includes('embedded')) {
    return COURSE_PHOTO_LIBRARY[4]
  }
  if (hay.includes('electr') || hay.includes('signal') || hay.includes('circuit') || hay.includes('lab')) {
    return COURSE_PHOTO_LIBRARY[5]
  }
  if (hay.includes('software') || hay.includes('program') || hay.includes('system') || hay.includes('data')) {
    return COURSE_PHOTO_LIBRARY[6]
  }
  const index = Math.abs(courseId) % COURSE_PHOTO_LIBRARY.length
  return COURSE_PHOTO_LIBRARY[index]
}
