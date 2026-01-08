"use client"

import { collection, addDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"

export function useCurhat() {
  async function createCurhat(data: {
    content: string
    uid: string
  }) {
    await addDoc(collection(db, "curhat"), {
      ...data,
      createdAt: Date.now(),
      likes: [],
      reports: 0,
    })
  }

  return { createCurhat }
}
