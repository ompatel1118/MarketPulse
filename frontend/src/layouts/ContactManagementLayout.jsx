import { Outlet } from 'react-router-dom'
import { useOutletContext } from 'react-router-dom'

export default function ContactManagementLayout() {
  const salesData = useOutletContext()
  return <Outlet context={salesData} />
}
