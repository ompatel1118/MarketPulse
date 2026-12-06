import { Outlet, useOutletContext } from 'react-router-dom'

export default function LeadManagementLayout() {
  const salesData = useOutletContext()
  return <Outlet context={salesData} />
}
